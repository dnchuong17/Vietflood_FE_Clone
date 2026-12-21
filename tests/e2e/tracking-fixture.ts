import type { Page, WebSocketRoute } from '@playwright/test';
import { API, expect, type Role } from './fixtures';

// Synthetic Socket.IO peer. No operational server or device GPS is contacted.
export async function openTracking(page: Page, role: Role, options: { reportIds?: number[]; ready?: boolean } = {}) {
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
        if (options.ready !== false) send('tracking-ready');
      } else if (packet.startsWith('42/tracking,')) {
        const frame = JSON.parse(packet.slice('42/tracking,'.length));
        frames.push(frame);
        if (frame[0] === 'tracking-list') send('tracking-reports', (options.reportIds ?? [12]).map(reportId=>({reportId})));
      }
    });
    socket.send('0{"sid":"fixture","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}');
  });
  await page.goto('/theo-doi');
  if (role !== 'admin' && options.ready !== false) {
    await expect(page.getByText('Đã kết nối', { exact: true })).toBeVisible();
    expect(authenticated).toBe(true);
  }
  const session = (state: string, code?: string) => send('tracking-session', {
    id: 'a', rescuerName: 'An', reportId: 12, state, expiresAt: Date.now() + 120000, code,
  });
  return { frames, send, session, count: () => connections, disconnect: () => peer!.close() };
}