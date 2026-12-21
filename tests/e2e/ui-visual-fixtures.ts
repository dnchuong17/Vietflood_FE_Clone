import { test as base, expect } from '@playwright/test';
import { APP, API, token, reports, profile, type Role } from './fixtures';

export const incidentId = '11111111-1111-4111-8111-111111111111';
export const longAddress = 'Số 128 đường Nguyễn Thị Minh Khai, khu vực ven sông cần đối chiếu thông tin — dữ liệu minh họa kiểm thử';
const timestamp = '2026-12-20T08:30:00Z';
const source = { ...reports[0], addressLine: longAddress, description: 'SYNTHETIC — Nước ngập một phần mặt đường gần cầu. Người dân đề nghị kiểm tra lối đi an toàn, có ảnh minh chứng và vị trí cần xác nhận.' };
const incident = {
  id: incidentId, title: 'SYNTHETIC — Ngập tại khu vực ven sông Hải Châu', province: 'Thành phố Đà Nẵng', ward: 'Phường Hải Châu', address: longAddress,
  lat: 16.047, lng: 108.206, status: 'UNDER_REVIEW', severity: 'HIGH', version: 1, evidence_version: 1, assignee_id: 2,
  reportCount: 2, isUrgent: false, needsVerification: true, first_reported_at: timestamp, latest_reported_at: timestamp, updated_at: timestamp, merged_into: null,
};
const session = { sessionId: 'audit-chat', title: 'SYNTHETIC — Chuẩn bị trước mùa mưa lũ', createdAt: timestamp, updatedAt: timestamp };
const snapshot = {
  documentId: 'audit-guide', version: 1, title: 'SYNTHETIC — Hướng dẫn chuẩn bị trước mùa mưa', sourceUrl: 'https://example.invalid/audit-guide', active: true,
  text: Array.from({ length: 10 }, (_, i) => `${i + 1}. Nguồn minh họa phục vụ kiểm tra giao diện, không phải thông báo ứng cứu. Chuẩn bị đèn pin, nước uống và các giấy tờ cần thiết. Chỉ di chuyển khi điều kiện thực tế cho phép và theo hướng dẫn của cơ quan chức năng.`).join('\n\n'),
};
const messages = [{ id: 'audit-user', role: 'user', content: 'Tôi cần chuẩn bị gì trước mùa mưa lũ?', kind: 'knowledge', createdAt: timestamp },
  { id: 'audit-assistant', role: 'assistant', content: 'Nội dung minh họa: chuẩn bị vật dụng thiết yếu, bảo vệ giấy tờ và theo dõi thông tin chính thức. Đây là dữ liệu kiểm thử giao diện, không phải tư vấn theo tình hình thời gian thực.', kind: 'knowledge', createdAt: timestamp,
    status: 'answered', generationMode: 'grounded_synthesis', sourceSupportPercent: 100, sources: [{ id: 'citation1', citation: 1, documentId: snapshot.documentId, version: 1, title: snapshot.title, sectionPath: ['Chuẩn bị'], sourceUrl: snapshot.sourceUrl, snapshotUrl: '/tro-ly/nguon/audit-guide/1', chunkHash: 'SYNTHETIC' }] }];

export type AuditState = { mode: 'data' | 'empty' | 'error' | 'loading'; longCopy: boolean; requests: string[]; unexpected: string[]; writes: string[]; blocked: string[]; errors: string[]; release: () => void };
export const test = base.extend<{ audit: AuditState; role: Role | null }>({
  role: [null, { option: true }],
  audit: [async ({ context, role, colorScheme }, runFixture) => {
    const held: (() => void)[] = [];
    const state: AuditState = { mode: 'data', longCopy: false, requests: [], unexpected: [], writes: [], blocked: [], errors: [], release: () => held.splice(0).forEach(resolve => resolve()) };
    await context.addInitScript(({ value, mode, origin }) => {
      if (location.origin !== origin) return;
      localStorage.setItem('theme', mode);
      if (value) localStorage.setItem('vietflood_access_token', value);
      Object.defineProperty(navigator, 'geolocation', { value: {
        getCurrentPosition() { throw new Error('Device location is forbidden during visual audit'); },
        watchPosition() { throw new Error('Device location is forbidden during visual audit'); }, clearWatch() {},
      } });
    }, { value: role ? token(role) : null, mode: colorScheme ?? 'light', origin: APP });
    context.on('page', page => page.on('pageerror', error => state.errors.push(error.message)));
    // Local protocol peer only: never connects to the operational tracking server.
    await context.routeWebSocket('**/*', socket => {
      if (!socket.url().startsWith(API.replace('http:', 'ws:'))) { state.blocked.push(socket.url()); return socket.close(); }
      socket.onMessage(raw => {
        const packet = String(raw);
        if (packet.startsWith('40/tracking,')) {
          socket.send('40/tracking,{"sid":"visual-audit-only"}');
          socket.send('42/tracking,["tracking-ready"]');
        } else if (packet.startsWith('42/tracking,') && packet.includes('tracking-list')) {
          socket.send('42/tracking,["tracking-reports",[{"reportId":101}]]');
        }
      });
      socket.send('0{"sid":"visual-audit-only","upgrades":[],"pingInterval":25000,"pingTimeout":20000}');
    });
    await context.route('**/*', async route => {
      const request = route.request(), url = new URL(request.url()), path = url.pathname;
      const longCopy = (value: unknown, key = ''): unknown => {
        if (Array.isArray(value)) return value.map(item => longCopy(item));
        if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,longCopy(item,key)]));
        if (typeof value === 'string' && ['title','addressLine','address','description'].includes(key)) return `${value} — ${longAddress} — SYNTHETIC_${'DIA_CHI_CAN_DOI_CHIEU_'.repeat(4)}`;
        if (typeof value === 'string' && key === 'username') return `SYNTHETIC_${'NGUYEN_THI_MINH_ANH_'.repeat(5)}`;
        return value;
      };
      const reply = (body: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Credentials': 'true' }, body: JSON.stringify(state.longCopy ? longCopy(body) : body) });
      state.requests.push(`${request.method()} ${url.origin}${path}`);
      if (request.method() === 'OPTIONS') return reply({});
      if (!['GET', 'HEAD'].includes(request.method())) { state.writes.push(`${request.method()} ${path}`); return reply({ message: 'Visual audit is read-only' }, 501); }
      if (url.origin === API) {
        // Legacy polling clients render the explicit disconnected state; never open a live transport.
        // WebSocket-only clients use the synthetic protocol peer above.
        if (path === '/socket.io/') return route.abort('connectionfailed');
        if (path === '/auth/profile') return reply({ ...profile(role ?? 'citizen'), phone: '0900000000', province: 'Thành phố Đà Nẵng', ward: 'Phường Hải Châu', addressLine: longAddress });
        if (state.mode === 'loading') await new Promise<void>(resolve => held.push(resolve));
        if (state.mode === 'error') return reply({ message: 'SYNTHETIC — Dịch vụ tạm thời không khả dụng. Vui lòng thử lại.' }, 503);
        const empty = state.mode === 'empty';
        if (path === '/reports' || path === '/reports/user') return reply(empty ? [] : [source, ...reports.slice(1)]);
        if (/^\/reports\/\d+$/.test(path)) return reply(source);
        if (path === '/auth/all') return reply(empty ? [] : [
          { ...profile('citizen'), id: 1, first_name: 'Nguyễn Thị', last_name: 'Minh Anh', phone: '0900000000' },
          { ...profile('relief'), id: 2, first_name: 'Trần', last_name: 'Quang Hải', phone: '0900000001', username: 'SYNTHETIC-cuu-tro' },
          { ...profile('admin'), id: 3, username: 'SYNTHETIC-admin' },
        ]);
        if (path === '/chat/sessions') return reply({ items: empty ? [] : [session], nextCursor: null });
        if (path === '/chat/sessions/audit-chat/messages') return reply({ session, items: messages, nextCursor: null, pendingAction: null });
        if (path === '/chat/sources/audit-guide/versions/1') return reply(snapshot);
        if (path === '/incidents/analytics') return reply({ generatedAt: timestamp, filters: {}, totalIncidents: 1, totalReports: 9, linkedReports: 2, ungroupedReports: 7, missingGpsReports: 1,
          bySeverity: [{key:'HIGH',count:1}], byStatus: [{key:'UNDER_REVIEW',count:1}], dailyReports: [{date:'2026-12-20',count:9}],
          topAreas: [{province:incident.province,ward:incident.ward,reportCount:9,incidentCount:1}],
          map: { incidents: [{...incident,title:'SYNTHETIC — Tuyến đường Nguyễn Thị Minh Khai bị ngập, người dân cần đối chiếu lối đi an toàn trước khi di chuyển',priority:{value:'HIGH',provenance:'estimate',requiresHumanDecision:true,reasonCodes:[],factIds:[],sourceReportIds:[101],evidenceVersion:1}}],density:[],incidentTotal:1,incidentReturned:1,densityReportTotal:8,limit:500,truncated:false } });
        if (path === '/incidents/overview') return reply({ totalReports: empty ? 0 : 9, totalIncidents: empty ? 0 : 1, highPriority: 1, awaitingVerification: 1, recentlyUpdated: 1, pendingReviews: 0, failedJobs: 0, queuedJobs: 0, oldestJobSeconds: null, mode: 'review', processingEnabled: false });
        if (path === '/incidents') return reply({ items: empty ? [] : [incident], nextCursor: null });
        if (path === '/incidents/review') return reply({ items: [], nextCursor: null });
        if (path === '/incidents/assignees') return reply({ items: [{ id: 2, username: 'SYNTHETIC-cuu-tro' }], nextCursor: null });
        if (path === `/incidents/${incidentId}`) return reply({ ...incident, analysisRequired: false, summary: null, summaryStale: false, summaryJob: null, facts: [], editorialSummary: null, blockedRoadReports: 0, strandedPeopleReports: 0, strandedVehicleReports: 0, priority: { value: 'HIGH', provenance: 'estimate', requiresHumanDecision: true, reasonCodes: [], factIds: [], sourceReportIds: [101], evidenceVersion: 1 } });
        if (path === `/incidents/${incidentId}/reports`) return reply({ items: [{ id: 101, manual: false, archived_at: null, snapshot: source, originalSnapshot: source, revisionCount: 1 }], nextCursor: null });
        if (path === `/incidents/${incidentId}/history`) return reply({ items: [], nextCursor: null });
        state.unexpected.push(path); return reply({ message: 'Unmodeled local visual fixture' }, 501);
      }
      if (url.origin === 'https://provinces.open-api.vn') return reply(path.includes('/w/') ? [{ code: 20194, name: 'Phường Hải Châu', province_code: 48 }] : [{ code: 48, name: 'Thành phố Đà Nẵng' }, { code: 79, name: 'Thành phố Hồ Chí Minh' }]);
      if (url.hostname === 'embed.windy.com') return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="vi"><meta charset="utf-8"><style>body{margin:0;background:#d9e8e9;color:#163e52;font:16px system-ui;height:100vh;display:grid;place-content:center;text-align:center;background-image:linear-gradient(#99bfc133 1px,transparent 1px),linear-gradient(90deg,#99bfc133 1px,transparent 1px);background-size:36px 36px}</style><body><strong>BẢN ĐỒ FIXTURE NGOẠI TUYẾN</strong><p>Chỉ kiểm tra bố cục iframe, không xác nhận dữ liệu Windy.</p></body></html>' });
      if (url.origin === APP && !path.startsWith('/api/')) return route.continue();
      state.blocked.push(url.href); return route.abort();
    });
    try { await runFixture(state); }
    finally {
      state.release();
      expect(state.writes, 'No operational writes').toEqual([]);
      expect(state.unexpected, 'All API reads must be explicitly modeled').toEqual([]);
      expect(state.errors, 'No uncaught browser exceptions').toEqual([]);
    }
  }, { auto: true }],
});
export { expect };