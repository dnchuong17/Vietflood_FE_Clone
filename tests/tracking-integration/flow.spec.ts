import {
  test,
  expect,
  type Browser,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { createRequire } from 'node:module';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
const requireFixture = createRequire(path.resolve('package.json'));
const { startFixture } = requireFixture(
  './tests/tracking-integration/server.cjs',
);
const APP = 'http://127.0.0.1:3105';
const API = 'http://127.0.0.1:4310';
type Actor = 'citizen' | 'relief' | 'outsider' | 'privileged';
type Counts = Record<Actor, { uploaded: number; delivered: number }>;
type Harness = {
  reportId: number;
  actor: (name: Actor) => { profile: Record<string, unknown>; token: string };
  probe: (
    name: Actor,
  ) => Promise<{ ready: boolean; reason?: string; disconnected?: boolean }>;
  reset: () => void;
  revoke: () => void;
  drop: (name: Actor) => void;
  counts: () => Counts;
  close: () => Promise<void>;
};
let server: Harness;
let contexts: BrowserContext[] = [];
let blocked: string[] = [];
let exceptions: string[] = [];
const evidence = path.resolve(
  process.env.TRACKING_INTEGRATION_OUTPUT ??
    'docs/qa/evidence/tracking-mock-integration',
);

test.beforeAll(async () => {
  server = await startFixture();
});
test.beforeEach(() => {
  server.reset();
  blocked = [];
  exceptions = [];
});
test.afterEach(async ({}, info) => {
  const counts = server.counts();
  await info.attach('synthetic-recipient-event-counts', {
    body: JSON.stringify(counts, null, 2),
    contentType: 'application/json',
  });
  await Promise.all(contexts.map((context) => context.close()));
  contexts = [];
  expect(blocked, 'No external network / unknown HTTP operations').toEqual([]);
  expect(exceptions, 'No browser exceptions').toEqual([]);
});
test.afterAll(async () => {
  await server?.close();
});

async function open(
  browser: Browser,
  actor: Actor,
  scheme: 'light' | 'dark',
  viewport: { width: number; height: number },
  // Playwright's WebSocket proxy drops frames sent while a page unloads.
  nativeSocket = false,
) {
  const identity = server.actor(actor);
  const context = await browser.newContext({
    viewport,
    colorScheme: scheme,
    reducedMotion: 'reduce',
    locale: 'vi-VN',
    serviceWorkers: 'block',
  });
  contexts.push(context);
  await context.addInitScript(
    ({ identity, app, scheme }) => {
      if (location.origin !== app) return;
      localStorage.setItem('vietflood_access_token', identity.token);
      localStorage.setItem('theme', scheme);
      const watches = new Map<number, PositionCallback>();
      let next = 0;
      Object.defineProperty(navigator, 'geolocation', {
        value: {
          watchPosition(ok: PositionCallback, fail: PositionErrorCallback) {
            if (document.body.dataset.deny === 'yes') {
              queueMicrotask(() =>
                fail({ code: 1 } as GeolocationPositionError),
              );
              return ++next;
            }
            const id = ++next;
            watches.set(id, ok);
            document.body.dataset.watches = String(watches.size);
            return id;
          },
          clearWatch(id: number) {
            watches.delete(id);
            document.body.dataset.watches = String(watches.size);
          },
        },
      });
      // Synthetic coordinates injected only into the local browser, never device GPS.
      Object.assign(window, {
        syntheticGPS: () => {
          for (const ok of watches.values())
            ok({
              coords: { latitude: 10, longitude: 106, accuracy: 4 },
              timestamp: Date.now(),
            } as GeolocationPosition);
        },
      });
    },
    { identity, app: APP, scheme },
  );
  await context.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin === APP && ['GET', 'HEAD'].includes(req.method())) {
      const remoteImage = url.pathname === '/_next/image' && !/^\/(?!\/)/.test(url.searchParams.get('url') ?? '');
      if (url.pathname.startsWith('/api/') || remoteImage) {
        blocked.push(req.method() + ' ' + url.origin + url.pathname);
        return route.abort();
      }
      return route.continue();
    }
    if (url.origin === API && ['GET', 'OPTIONS'].includes(req.method())) {
      if (req.method() === 'OPTIONS')
        return route.fulfill({
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': APP,
            'Access-Control-Allow-Headers': '*',
          },
        });
      if (url.pathname === '/auth/profile' || url.pathname === '/reports')
        return route.fulfill({
          contentType: 'application/json',
          headers: { 'Access-Control-Allow-Origin': APP },
          body: JSON.stringify(
            url.pathname === '/auth/profile' ? identity.profile : [],
          ),
        });
    }
    if (
      url.origin === 'https://provinces.open-api.vn' &&
      req.method() === 'GET' &&
      ['/api/v2/p/', '/api/v2/w/'].includes(url.pathname)
    )
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(
          url.pathname.endsWith('/p/')
            ? [{ code: 79, name: 'Thành phố SYNTHETIC' }]
            : [{ code: 79001, name: 'Phường SYNTHETIC', province_code: 79 }],
        ),
      });
    // Map tiles are decoration; never fetched from the network here.
    if (url.hostname.endsWith('.tile.openstreetmap.org')) return route.abort();
    blocked.push(req.method() + ' ' + url.origin + url.pathname);
    return route.abort();
  });
  if (!nativeSocket) await context.routeWebSocket('**/*', (ws) => {
    const url = new URL(ws.url());
    if (url.origin === 'ws://127.0.0.1:4310' && url.pathname === '/socket.io/')
      ws.connectToServer();
    else {
      blocked.push('WS ' + url.origin + url.pathname);
      ws.close();
    }
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => exceptions.push(error.message));
  await page.goto(APP + '/theo-doi');
  if (actor === 'privileged') await expect(page).toHaveURL(APP + '/cuu-tro');
  else
    await expect(page.getByText('Đã kết nối', { exact: true })).toBeVisible();
  return page;
}
async function watchCount(page: Page, expected: number) {
  await expect
    .poll(() => page.evaluate(() => Number(document.body.dataset.watches ?? 0)))
    .toBe(expected);
}
async function gps(page: Page) {
  await page.evaluate(() =>
    (window as unknown as { syntheticGPS: () => void }).syntheticGPS(),
  );
}
async function request(relief: Page, citizen: Page) {
  const send = relief.getByRole('button', { name: `Gửi yêu cầu cho báo cáo #${server.reportId}`, exact: true });
  await expect(send).toBeInViewport();
  await send.click();
  for (const name of ['Chia sẻ ngay', 'Xác minh bằng mã', 'Từ chối']) {
    const action = citizen.getByRole('button', { name, exact: true });
    await expect(action).toBeInViewport();
    // Also detect a fixed footer covering the action; visibility alone does not.
    await expect.poll(() => action.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const target = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return target === element || (target !== null && element.contains(target));
    })).toBe(true);
  }
  await expect(relief.getByText('Đang chờ người dân đồng ý.', { exact: true })).toBeVisible();
}
async function point(relief: Page) {
  await expect(relief.getByRole('heading', {name: `Đang theo dõi báo cáo #${server.reportId}`, exact:true})).toBeVisible();
  await expect(relief.getByText(/10\.000000, 106\.000000/)).toBeVisible();
}
async function capture(page: Page, project: string, label: string) {
  const dir = path.join(evidence, project);
  await mkdir(dir, { recursive: true });
  await page.screenshot({
    path: path.join(dir, label + '.png'),
    fullPage: true,
  });
}

for (const decision of ['direct', 'code', 'reject'] as const) {
  test(`three roles + unassigned recipient: ${decision}`, async ({
    browser,
    colorScheme,
    viewport,
  }, info) => {
    const scheme = colorScheme === 'dark' ? 'dark' : 'light';
    const vp = viewport ?? { width: 1440, height: 1000 };
    const citizen = await open(browser, 'citizen', scheme, vp);
    const relief = await open(browser, 'relief', scheme, vp);
    const outsider = await open(browser, 'outsider', scheme, vp);
    const privileged = await open(browser, 'privileged', scheme, vp);
    await expect(
      outsider.getByText('Chưa có báo cáo được phân công.', { exact: true }),
    ).toBeVisible();
    await expect(
      privileged.getByRole('link', { name: 'Yêu cầu vị trí', exact: true }),
    ).toHaveCount(0);
    await watchCount(citizen, 0);
    await request(relief, citizen);
    await watchCount(citizen, 0);
    await gps(citizen);
    expect(server.counts().citizen.uploaded).toBe(0);
    expect(server.counts().relief.delivered).toBe(0);
    await capture(citizen, info.project.name, decision + '-pending');
    if (decision === 'reject') {
      await citizen
        .getByRole('button', { name: 'Từ chối', exact: true })
        .click();
      await expect(
        relief.getByText('Yêu cầu đã bị từ chối.', { exact: true }),
      ).toBeVisible();
      await gps(citizen);
      await watchCount(citizen, 0);
      expect(server.counts().relief.delivered).toBe(0);
      return;
    }
    await citizen
      .getByRole('button', {
        name: decision === 'direct' ? 'Chia sẻ ngay' : 'Xác minh bằng mã',
        exact: true,
      })
      .click();
    if (decision === 'code') {
      await expect(relief.getByLabel('Mã xác minh')).toBeVisible();
      await watchCount(citizen, 0);
      const code = await citizen.locator('strong.tracking-widest').innerText();
      const wrong = code === '111111' ? '222222' : '111111';
      await relief.getByLabel('Mã xác minh').fill(wrong);
      await relief
        .getByRole('button', { name: 'Xác minh', exact: true })
        .click();
      await expect(
        relief.getByText('Mã không đúng. Vui lòng thử lại.', { exact: true }),
      ).toBeVisible();
      await watchCount(citizen, 0);
      await gps(citizen);
      expect(server.counts().citizen.uploaded).toBe(0);
      expect(server.counts().relief.delivered).toBe(0);
      await relief.getByLabel('Mã xác minh').fill(code);
      await relief
        .getByRole('button', { name: 'Xác minh', exact: true })
        .click();
    }
    await watchCount(citizen, 1);
    await gps(citizen);
    await point(relief);
    expect(server.counts().relief.delivered).toBe(1);
    // Both directions: the resident also sees the rescuer approaching.
    await watchCount(relief, 1);
    await gps(relief);
    await expect(citizen.getByText(/Người cứu hộ: 10\.000000, 106\.000000/)).toBeVisible();
    await expect(citizen.getByLabel('Bản đồ vị trí trực tiếp')).toBeVisible();
    expect(server.counts().citizen.delivered).toBe(1);
    expect(server.counts().outsider.delivered).toBe(0);
    expect(server.counts().privileged.delivered).toBe(0);
    await expect(outsider.getByText(/10\.000000/)).toHaveCount(0);
    await capture(relief, info.project.name, decision + '-recipient');
    await citizen
      .getByRole('button', { name: 'Dừng chia sẻ', exact: true })
      .click();
    await watchCount(citizen, 0);
    await expect(
      relief.getByText('Đã dừng chia sẻ.', { exact: true }),
    ).toBeVisible();
    await expect(relief.getByText(/10\.000000/)).toHaveCount(0);
    await gps(citizen);
    expect(server.counts().relief.delivered).toBe(1);
    await mkdir(path.join(evidence, info.project.name), { recursive: true });
    await writeFile(
      path.join(evidence, info.project.name, decision + '-counts.json'),
      JSON.stringify(server.counts(), null, 2),
    );
  });
}

test('five wrong codes lock without GPS', async ({
  browser,
  colorScheme,
  viewport,
}) => {
  const scheme = colorScheme === 'dark' ? 'dark' : 'light',
    vp = viewport ?? { width: 1440, height: 1000 };
  const citizen = await open(browser, 'citizen', scheme, vp),
    relief = await open(browser, 'relief', scheme, vp);
  await request(relief, citizen);
  await citizen
    .getByRole('button', { name: 'Xác minh bằng mã', exact: true })
    .click();
  const code = await citizen.locator('strong.tracking-widest').innerText(),
    wrong = code === '111111' ? '222222' : '111111';
  for (let i = 0; i < 5; i++) {
    await relief.getByLabel('Mã xác minh').fill(wrong);
    await relief.getByRole('button', { name: 'Xác minh', exact: true }).click();
    if (i < 4) {
      await expect(
        relief.getByText('Mã không đúng. Vui lòng thử lại.', { exact: true }),
      ).toBeVisible();
      await expect(
        relief.getByRole('button', { name: 'Xác minh', exact: true }),
      ).toBeEnabled();
    }
  }
  await expect(citizen.getByText(/nhập sai mã quá nhiều lần/)).toBeVisible();
  await watchCount(citizen, 0);
  expect(server.counts().relief.delivered).toBe(0);
});

for (const ending of ['revoked', 'disconnect', 'denied-gps'] as const) {
  test(`active teardown: ${ending}`, async ({
    browser,
    colorScheme,
    viewport,
  }) => {
    const scheme = colorScheme === 'dark' ? 'dark' : 'light',
      vp = viewport ?? { width: 1440, height: 1000 };
    const citizen = await open(browser, 'citizen', scheme, vp),
      relief = await open(browser, 'relief', scheme, vp, ending === 'disconnect');
    if (ending === 'denied-gps')
      await citizen.evaluate(() => {
        document.body.dataset.deny = 'yes';
      });
    await request(relief, citizen);
    await citizen
      .getByRole('button', { name: 'Chia sẻ ngay', exact: true })
      .click();
    if (ending === 'denied-gps') {
      await expect(citizen.getByText(/từ chối quyền GPS/)).toBeVisible();
      await watchCount(citizen, 0);
      expect(server.counts().relief.delivered).toBe(0);
      return;
    }
    await watchCount(citizen, 1);
    await gps(citizen);
    await point(relief);
    if (ending === 'revoked') {
      server.revoke();
      await gps(citizen);
      await expect(
        citizen.getByText(/Quyền theo dõi đã bị thu hồi/),
      ).toBeVisible();
      await watchCount(citizen, 0);
      await expect(relief.getByText(/10\.000000/)).toHaveCount(0);
    } else {
      await relief.goto('about:blank');
      await expect(
        citizen.getByText(
          /^Đã dừng chia sẻ\.$/,
        ),
      ).toBeVisible();
      await watchCount(citizen, 0);
    }
    await gps(citizen);
    expect(server.counts().relief.delivered).toBe(1);
  });
}
test('a request reaches any page, and an approved session survives a network drop', async ({
  browser,
  colorScheme,
  viewport,
}, info) => {
  const scheme = colorScheme === 'dark' ? 'dark' : 'light',
    vp = viewport ?? { width: 1440, height: 1000 };
  const citizen = await open(browser, 'citizen', scheme, vp),
    relief = await open(browser, 'relief', scheme, vp);
  await citizen.goto(APP + '/huong-dan');
  await relief.getByRole('button', { name: `Gửi yêu cầu cho báo cáo #${server.reportId}`, exact: true }).click();
  const dialog = citizen.getByRole('dialog');
  await expect(dialog).toContainText('SYNTHETIC Cứu hộ An');
  await watchCount(citizen, 0);
  await capture(citizen, info.project.name, 'request-on-another-page');
  await dialog.getByRole('button', { name: 'Chia sẻ ngay', exact: true }).click();
  await expect(citizen.getByRole('complementary', { name: 'Phiên vị trí đang mở' })).toContainText('Đang chia sẻ vị trí');
  await watchCount(citizen, 1);
  await gps(citizen);
  await point(relief);

  server.drop('citizen');
  // The tab reconnects and resumes the same approved session without asking again.
  await expect.poll(async () => {
    await gps(citizen);
    return server.counts().relief.delivered;
  }).toBeGreaterThan(1);
  await expect(citizen.getByRole('dialog')).toHaveCount(0);
  await citizen.getByRole('complementary', { name: 'Phiên vị trí đang mở' })
    .getByRole('button', { name: 'Dừng', exact: true }).click();
  await watchCount(citizen, 0);
  await expect(relief.getByText('Đã dừng chia sẻ.', { exact: true })).toBeVisible();
  await watchCount(relief, 0);
  expect(server.counts().outsider.delivered).toBe(0);
});

test('gateway rejects privileged role and an unassigned request over the real wire', async () => {
  expect(await server.probe('privileged')).toMatchObject({
    ready: false,
    disconnected: true,
  });
  expect(await server.probe('outsider')).toMatchObject({
    ready: true,
    reason: 'denied',
  });
  expect(server.counts().privileged.delivered).toBe(0);
  expect(server.counts().outsider.delivered).toBe(0);
});