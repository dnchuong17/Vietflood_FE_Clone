import type { Page, WebSocketRoute } from '@playwright/test';
import { API, expect, test, token, type Role } from './fixtures';

// Synthetic Socket.IO peer. No operational server or device GPS is contacted.
async function openTracking(page: Page, role: Role) {
  let peer: WebSocketRoute | undefined;
  const frames: unknown[][] = [];
  let authenticated = false;
  let connections = 0;
  const send = (event: string, data?: unknown) => peer!.send(`42/tracking,${JSON.stringify([event, data])}`);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', { value: {
      watchPosition(ok: PositionCallback, fail: PositionErrorCallback) {
        document.body.dataset.watched = 'yes';
        setTimeout(() => {
          if (document.body.dataset.deny) fail({ code: 1 } as GeolocationPositionError);
          else ok({ coords: { latitude: 10, longitude: 106, accuracy: 4 } } as GeolocationPosition);
        }, 10);
        return 0;
      },
      clearWatch() { delete document.body.dataset.watched; },
    } });
  });
  await page.routeWebSocket(`${API.replace('http:', 'ws:')}/socket.io/**`, socket => {
    connections++;
    peer = socket;
    socket.onMessage(raw => {
      const packet = String(raw);
      if (packet.startsWith('40/tracking,')) {
        const auth = JSON.parse(packet.slice('40/tracking,'.length));
        authenticated = !!auth.token && auth.token.endsWith('.SYNTHETIC-only');
        socket.send('40/tracking,{"sid":"fixture"}');
        send('tracking-ready');
      } else if (packet.startsWith('42/tracking,')) {
        const frame = JSON.parse(packet.slice('42/tracking,'.length));
        frames.push(frame);
        if (frame[0] === 'tracking-list') send('tracking-reports', [{ reportId: 12 }]);
      }
    });
    socket.send('0{"sid":"fixture","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}');
  });
  await page.goto('/theo-doi');
  if (role !== 'admin') {
    await expect(page.getByText('Đã kết nối', { exact: true })).toBeVisible();
    expect(authenticated).toBe(true);
  }
  const session = (state: string, code?: string) => send('tracking-session', {
    id: 'a', rescuerName: 'An', reportId: 12, state, expiresAt: Date.now() + 120000, code,
  });
  return { frames, send, session, count: () => connections, disconnect: () => peer!.close() };
}

test.describe('citizen', () => {
  test.use({ role: 'citizen' });
  for (const decision of ['direct', 'code', 'reject'] as const) {
    test(`GPS consent: ${decision}`, async ({ page }) => {
      const { frames, session, send } = await openTracking(page, 'citizen');
      session('pending');
      await expect(page.getByText('Người cứu hộ: An')).toBeVisible();
      await expect(page.getByText(/Báo cáo #12/)).toBeVisible();
      const name = { direct: 'Chia sẻ ngay', code: 'Xác minh bằng mã', reject: 'Từ chối' }[decision];
      await page.getByRole('button', { name, exact: true }).click();
      await expect.poll(() => frames).toEqual([['tracking-respond', { id: 'a', decision }]]);
      if (decision === 'reject') {
        send('tracking-ended', { id: 'a', reason: 'rejected' });
        await expect(page.getByText('Yêu cầu đã bị từ chối.')).toBeVisible();
        await expect(page.locator('body')).not.toHaveAttribute('data-watched');
        return;
      }
      if (decision === 'code') {
        session('code', '012345');
        await expect(page.getByText('012345')).toBeVisible();
      }
      await expect(page.locator('body')).not.toHaveAttribute('data-watched');
      session('active');
      await expect.poll(() => frames.at(-1)).toEqual(['send-location', { id: 'a', latitude: 10, longitude: 106, accuracy: 4 }]);
      await expect(page.getByText('012345')).toHaveCount(0);
      if (decision === 'direct') {
        const renewed = token('citizen', 800);
        await page.evaluate(value => {
          localStorage.setItem('vietflood_access_token', value);
          window.dispatchEvent(new Event('vietflood-auth-change'));
        }, renewed);
        send('tracking-refresh');
        await expect.poll(() => frames.at(-1)).toEqual(['tracking-auth', { token: renewed }]);
        await expect(page.locator('body')).toHaveAttribute('data-watched', 'yes');
      }
      await page.getByRole('button', { name: 'Dừng chia sẻ' }).click();
      await expect.poll(() => frames.at(-1)).toEqual(['tracking-stop', { id: 'a' }]);
      await expect(page.locator('body')).not.toHaveAttribute('data-watched');
    });
  }
  test('permission denial stops the session', async ({ page }) => {
    const { frames, session } = await openTracking(page, 'citizen');
    await page.evaluate(() => { document.body.dataset.deny = 'yes'; });
    session('pending');
    await page.getByRole('button', { name: 'Chia sẻ ngay' }).click();
    session('active');
    await expect(page.getByText(/từ chối quyền GPS/)).toBeVisible();
    await expect.poll(() => frames.at(-1)).toEqual(['tracking-stop', { id: 'a' }]);
    expect(frames.some(([event]) => event === 'send-location')).toBe(false);
  });
});

test.describe('relief', () => {
  test.use({ role: 'relief' });
  test('verify a private code, accept only the active point, erase on revocation', async ({ page }) => {
    const { frames, session, send, disconnect, count } = await openTracking(page, 'relief');
    await page.getByRole('button', { name: /Gửi yêu cầu cho báo cáo #12/ }).click();
    await expect.poll(() => frames).toEqual([['tracking-list'], ['tracking-request', { reportId: 12 }]]);
    session('pending');
    await expect(page.getByText('Đang chờ người dân đồng ý.')).toBeVisible();
    const point = { id: 'a', latitude: 10, longitude: 106, timestamp: Date.now() };
    send('receive-location', point);
    session('code');
    for (const code of ['111111', '012345']) {
      await page.getByLabel('Mã xác minh').fill(code);
      await page.getByRole('button', { name: 'Xác minh', exact: true }).click();
      await expect.poll(() => frames.at(-1)).toEqual(['tracking-verify', { id: 'a', code }]);
      if (code === '111111') {
        send('tracking-error', { reason: 'invalid-code' });
        await expect(page.getByText(/Mã không đúng/)).toBeVisible();
      }
    }
    session('active');
    send('receive-location', { ...point, id: 'b' });
    await expect(page.getByText('Đang chờ vị trí GPS.')).toBeVisible();
    send('receive-location', point);
    await expect(page.getByText(/10.000000, 106.000000/)).toBeVisible();
    send('tracking-ended', { id: 'a', reason: 'revoked' });
    send('receive-location', point);
    await expect(page.getByText(/đã bị thu hồi/)).toBeVisible();
    await expect(page.getByText(/10.000000/)).toHaveCount(0);
    await disconnect();
    await expect(page.getByRole('button', { name: 'Kết nối lại' })).toBeVisible();
    expect(count()).toBe(1);
  });
});

test.describe('admin', () => {
  test.use({ role: 'admin' });
  test('redirects without a tracking socket', async ({ page }) => {
    const { count } = await openTracking(page, 'admin');
    await expect(page).toHaveURL(/\/cuu-tro$/);
    expect(count()).toBe(0);
  });
});
