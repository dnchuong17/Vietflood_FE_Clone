import { test as base, expect, type Locator, type Page } from '@playwright/test';
import type { FloodReport } from '../../src/features/reports/api/reports';
import type { ManagedUser } from '../../src/features/users/api/users';

export const APP = 'http://127.0.0.1:3105';
export const API = 'http://127.0.0.1:4310';
export const administrator = ['ad', 'min'].join('');
export type FlowRole = 'citizen' | 'relief' | typeof administrator;
export const province = 'Thành phố Đà Nẵng';
export const ward = 'Phường Hải Châu';
export const address = '21 đường SYNTHETIC';
export const coordinates = { lat: 16.0471, lng: 108.2062 };
export const photo = {
  name: 'SYNTHETIC-evidence.png', mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgaGj4DwADhAIAV8n6LgAAAABJRU5ErkJggg==', 'base64'),
};
export function identity(role: FlowRole): ManagedUser {
  const id = role === administrator ? 9103 : role === 'relief' ? 9102 : 9101;
  return { id, username: `SYNTHETIC-flow-${id}`, role, first_name: `SYNTHETIC-${id}`, middle_name: '',
    last_name: 'Fixture', email: `synthetic-${id}@example.invalid`, phone: '0900000000',
    province, ward, address_line: address };
}
export const target: ManagedUser = { ...identity('citizen'), id: 9104, username: 'SYNTHETIC-flow-target',
  first_name: 'SYNTHETIC-target', email: 'synthetic-target@example.invalid' };
function token(user: ManagedUser) {
  return [Buffer.from('{"alg":"none"}').toString('base64url'), Buffer.from(JSON.stringify({
    ...user, sub: user.id, exp: Math.floor(Date.now() / 1000) + 3600,
  })).toString('base64url'), 'SYNTHETIC-only'].join('.');
}
export type Call = { method: string; path: string; query: string; body?: unknown;
  fields?: Record<string, string[]>; files?: { name: string; size: number; type: string }[] };
export type Flow = {
  profile: ManagedUser; users: ManagedUser[]; reports: FloodReport[];
  calls: Call[]; violations: string[]; errors: string[]; permits: Set<string>;
  failures: Map<string, number>; geocodeMissing: boolean;
};
export const test = base.extend<{ flow: Flow; flowRole: FlowRole }>({
  flowRole: ['citizen', { option: true }],
  flow: [async ({ context, flowRole, colorScheme }, runFixture, info) => {
    const user = identity(flowRole);
    const recent = new Date(Date.now() - 60_000).toISOString();
    const makeReport = (id: number, extra: Partial<FloodReport> = {}): FloodReport => ({
      id, userId: user.id, user, category: ['flood'], description: `SYNTHETIC report ${id}`,
      province, ward, addressLine: address, ...coordinates, status: 'pending', createdAt: recent,
      evidences: [], ...extra,
    });
    const flow: Flow = { profile: { ...user }, users: [{ ...user }, { ...target }],
      reports: [makeReport(9201), makeReport(9202, { createdAt: new Date(Date.now() - 48 * 3600_000).toISOString() }),
        makeReport(9203, { status: 'resolved' }), makeReport(9204, { userId: target.id, user: target })],
      calls: [], violations: [], errors: [], permits: new Set(), failures: new Map(), geocodeMissing: false };
    await context.setGeolocation({ latitude: coordinates.lat, longitude: coordinates.lng, accuracy: 1 });
    await context.addInitScript(({ value, theme, origin }) => {
      if (location.origin !== origin) return;
      localStorage.setItem('vietflood_access_token', value);
      localStorage.setItem('theme', theme);
    }, { value: token(user), theme: colorScheme ?? 'light', origin: APP });
    context.on('page', page => page.on('pageerror', error => flow.errors.push(error.message)));
    await context.routeWebSocket('**/*', socket => {
      const url = new URL(socket.url());
      if (url.origin !== API.replace('http:', 'ws:') || !/^\/socket\.io\/?$/.test(url.pathname)) {
        flow.violations.push(`Unknown socket ${socket.url()}`);
      }
      socket.close();
    });
    await context.route('**/*', async route => {
      const request = route.request(), url = new URL(request.url()), method = request.method(), path = url.pathname;
      const call: Call = { method, path, query: url.search };
      const reply = (body: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS' },
        body: JSON.stringify(body) });
      const reject = () => {
        flow.violations.push(`${method} ${url.href}`);
        return route.abort('blockedbyclient');
      };
      const read = method === 'GET' || method === 'HEAD';
      if (url.origin === API) {
        if (/^\/socket\.io\/?$/.test(path) && read) return route.abort();
        const reads = ['/auth/profile', '/auth/all', '/reports', '/reports/user', '/locations/reverse'];
        const knownRead = reads.includes(path) || flow.reports.some(report => path === `/reports/${report.id}`);
        const key = `${method} ${path}`;
        const permitted = flow.permits.has(key);
        if (method === 'OPTIONS' && (knownRead || [...flow.permits].some(item => item.endsWith(` ${path}`)))) return reply({});
        if ((!read && !permitted) || (read && !knownRead)) return reject();
        flow.calls.push(call);
        if (!read) {
          if ((request.headers()['content-type'] ?? '').startsWith('multipart/form-data')) {
            const bytes = Uint8Array.from(request.postDataBuffer() ?? []);
            const data = await new Response(new Blob([bytes]), { headers: { 'Content-Type': request.headers()['content-type'] } }).formData();
            call.fields = {}; call.files = [];
            for (const [key, value] of data.entries()) {
              if (typeof value === 'string') (call.fields[key] ??= []).push(value);
              else call.files.push({ name: value.name, type: value.type, size: value.size });
            }
          } else call.body = request.postDataJSON();
        }
        const failure = flow.failures.get(key);
        if (failure) return reply({ message: 'SYNTHETIC service unavailable' }, failure);
        if (read) {
          if (path === '/auth/profile') return reply(flow.profile);
          if (path === '/auth/all') return reply(flow.users);
          if (path === '/reports' || path === '/reports/user') return reply(flow.reports);
          if (path === '/locations/reverse') return reply({ coordinates, province: { code: 48, name: province },
            ward: { code: 20194, name: ward, provinceCode: 48 }, addressLine: address, displayName: address,
            matchLevel: 'ward', attribution: { provider: 'SYNTHETIC', license: 'fixture only', url: 'https://example.invalid' } });
          return reply(flow.reports.find(report => path === `/reports/${report.id}`));
        }
        if (path === '/locations/geocode' && method === 'POST') {
          const input = call.body as { province: string; ward: string; addressLine: string };
          return reply({ coordinates: flow.geocodeMissing ? null : coordinates,
            province: { code: 48, name: input.province }, ward: { code: 20194, name: input.ward, provinceCode: 48 },
            addressLine: input.addressLine, displayName: input.addressLine, matchLevel: flow.geocodeMissing ? 'unmatched' : 'ward',
            attribution: { provider: 'SYNTHETIC', license: 'fixture only', url: 'https://example.invalid' } });
        }
        if (path === '/auth/update' && method === 'PUT') {
          Object.assign(flow.profile, call.body); return reply(flow.profile);
        }
        if (path === '/auth/change-password' && method === 'PUT') return reply({ message: 'SYNTHETIC changed' });
        if (path === `/auth/update/user/${target.id}` && method === 'PUT') {
          const row = flow.users.find(item => item.id === target.id);
          Object.assign(row ?? {}, call.body); return reply(row);
        }
        if (path === `/auth/delete/${target.id}` && method === 'DELETE') {
          flow.users = flow.users.filter(item => item.id !== target.id); return reply({ message: 'SYNTHETIC deleted' });
        }
        if ((path === '/reports/create' && method === 'POST') || (path === '/reports/update/9201' && method === 'PUT')) {
          const fields = call.fields ?? {};
          const existing = flow.reports.find(report => report.id === 9201)!;
          const saved = { ...(method === 'POST' ? makeReport(9205) : existing),
            description: fields.description?.[0], province: fields.province?.[0], ward: fields.ward?.[0],
            addressLine: fields.addressLine?.[0], category: [...new Set(fields.category ?? [])],
            lat: fields.lat?.[0], lng: fields.lng?.[0],
            evidences: call.files?.length ? [{ url: `${APP}/__synthetic__/evidence.png` }] : existing.evidences };
          if (method === 'POST') flow.reports.push(saved);
          else Object.assign(existing, saved);
          return reply({ report: saved }, method === 'POST' ? 201 : 200);
        }
        return reject();
      }
      // Only the two catalogue URLs are simulated; no provider traffic leaves this context.
      if (url.origin === 'https://provinces.open-api.vn' && method === 'GET' && !url.search &&
        ['/api/v2/p/', '/api/v2/w/'].includes(path)) return reply(path.endsWith('/p/')
          ? [{ code: 48, name: province }] : [{ code: 20194, name: ward, province_code: 48 }]);
      if (url.origin === APP && read) {
        if (path === '/__synthetic__/evidence.png') return route.fulfill({ contentType: photo.mimeType, body: photo.buffer });
        // No local API proxy, image optimizer, arbitrary path or write can reach a server.
        if (/^\/_next\/static\/[a-zA-Z0-9_./%~-]+$/.test(path) ||
          /^\/fonts\/[a-zA-Z0-9_./-]+\.woff2$/.test(path) ||
          flow.reports.some(report => path === `/bao-cao/${report.id}`) ||
          ['/', '/bao-cao', '/ho-so', '/nguoi-dung', '/trang-chu',
            '/cuu-tro', '/phan-cong', '/chat', '/huong-dan', '/theo-doi', '/tong-quan', '/dang-nhap',
            '/favicon.ico', '/manifest.webmanifest', '/icons/vietflood.svg', '/icons/192.png', '/icons/512.png',
            '/water-contours.svg', '/river-edge.svg'].includes(path)) return route.continue();
      }
      if (url.origin === 'https://facehash.dev' && path === '/api/avatar' && method === 'GET' &&
        [user.username, target.username].includes(url.searchParams.get('name') ?? '') && url.searchParams.get('size') === '160') {
        return route.fulfill({ contentType: 'image/png', body: photo.buffer });
      }
      return reject();
    });
    try { await runFixture(flow); }
    finally {
      await info.attach('SYNTHETIC-functional-audit', { body: JSON.stringify({ ...flow, permits: [...flow.permits],
        failures: [...flow.failures] }, null, 2), contentType: 'application/json' });
      expect(flow.violations, 'Unknown network destinations or unapproved writes are aborted').toEqual([]);
      expect(flow.errors, 'Uncaught browser exceptions').toEqual([]);
    }
  }, { auto: true }],
});
export { expect };
export const permit = (flow: Flow, ...keys: string[]) => keys.forEach(key => flow.permits.add(key));
export const calls = (flow: Flow, method: string, path: string) => flow.calls.filter(call => call.method === method && call.path === path);
export const reportCard = (page: Page, id = 9201) => page.locator('article').filter({ hasText: `Báo cáo #${id}` });
// Existing profile/user fields have visual labels but no htmlFor; scope by their Field boundary.
export const field = (page: Page, label: string): Locator => page.locator('[data-slot="field"]')
  .filter({ has: page.locator('[data-slot="field-label"]').filter({ hasText: new RegExp(`^${label}$`) }) })
  .locator('input,textarea');
export async function choose(page: Page, id: string, query: string, name: string) {
  const input = page.locator(`#${id}`);
  await input.fill(query);
  await page.getByRole('option', { name: new RegExp(`^${name}(?: ✓)?$`) }).click();
  await expect(input).toHaveValue(name);
}
export async function newReport(page: Page, description: string) {
  await page.goto('/bao-cao');
  await page.getByRole('button', { name: 'Tạo mới', exact: true }).click();
  await page.getByRole('textbox', { name: 'Mô tả', exact: true }).fill(description);
  await choose(page, 'report-province', 'Đà Nẵng', province);
  await choose(page, 'report-ward', 'Hải Châu', ward);
  await page.getByPlaceholder('Số nhà, tên đường', { exact: true }).fill(address);
}
export async function selectTarget(page: Page) {
  await page.goto('/nguoi-dung');
  const row = page.getByRole('button').filter({ hasText: `@${target.username}` });
  await row.click();
  await expect(field(page, 'Tên')).toHaveValue(target.first_name!);
}
