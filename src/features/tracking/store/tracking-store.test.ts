import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { acceptsSession, validPoint, type Session } from "../lib/tracking-session";
import { createTrackingStore } from "./tracking-store";

const handlers = new Map<string, (data?: unknown) => void>();
const emit = vi.fn();
vi.mock("socket.io-client", () => ({ io: () => ({
  connected: true, emit, disconnect: vi.fn(), removeAllListeners: () => handlers.clear(),
  on: (event: string, handler: () => void) => handlers.set(event, handler),
}) }));
let access = "fixture";
let role = "citizen";
const refresh = vi.hoisted(() => vi.fn());
vi.mock("../../auth/lib/api-client", () => ({ ensureFreshAccessToken: refresh }));
vi.mock("../../auth/lib/auth-storage", () => ({
  getAccessToken: () => access, getAuthSessionRevision: () => 1,
  getAuthIdentity: () => ({ role, username: "fixture" }),
}));
const watchPosition = vi.fn(() => 0);
const clearWatch = vi.fn();
const send = (event: string, data?: unknown) => handlers.get(event)?.(data);
const pending: Session = { id: "a", reportId: 1, rescuerName: "An", state: "pending", expiresAt: 5000 };
const active: Session = { ...pending, state: "active" };
const point = { id: "a", latitude: 10, longitude: 106, timestamp: 100 };

beforeEach(() => {
  access = "fixture";
  role = "citizen";
  refresh.mockImplementation(async () => { access = "rotated"; });
  vi.useFakeTimers();
  vi.setSystemTime(0);
  vi.stubGlobal("window", { location: { origin: "http://localhost" }, setInterval, clearInterval,
    addEventListener: vi.fn(), removeEventListener: vi.fn() });
  vi.stubGlobal("navigator", { geolocation: { watchPosition, clearWatch } });
});
afterEach(() => {
  handlers.clear();
  vi.clearAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("private tracking", () => {
  it("renews only unchanged access tokens without interrupting GPS", async () => {
    const tracking = createTrackingStore("citizen");
    tracking.connect();
    send("tracking-ready");
    send("tracking-session", pending);
    tracking.respond("direct");
    send("tracking-session", active);
    await send("tracking-refresh");
    expect(refresh).toHaveBeenCalledWith(true);
    expect(emit).toHaveBeenLastCalledWith("tracking-auth", { token: "rotated" });
    access = "already-renewed";
    await send("tracking-refresh");
    expect(refresh).toHaveBeenCalledOnce();
    expect(emit).toHaveBeenLastCalledWith("tracking-auth", { token: "already-renewed" });
    expect(clearWatch).not.toHaveBeenCalled();
    expect(tracking.store.getState().session?.state).toBe("active");
  });
  it("requires the selected consent path and same unexpired request", () => {
    expect(acceptsSession("citizen", pending, active, "code", null, 0)).toBe(false);
    expect(acceptsSession("citizen", pending, active, "reject", null, 0)).toBe(false);
    expect(acceptsSession("citizen", pending, active, "direct", null, 5000)).toBe(false);
    expect(acceptsSession("citizen", pending, { ...active, id: "b" }, "direct", null, 0)).toBe(false);
    expect(validPoint({ ...point, longitude: Infinity })).toBe(false);
  });
  it("does not start GPS until approved and ignores callbacks after expiry", () => {
    const tracking = createTrackingStore("citizen");
    tracking.connect();
    send("tracking-ready");
    send("tracking-session", pending);
    send("tracking-session", active);
    tracking.respond("code");
    send("tracking-session", { ...pending, state: "code", code: "012345" });
    expect(watchPosition).not.toHaveBeenCalled();
    send("tracking-session", active);
    expect(watchPosition).toHaveBeenCalledOnce();
    expect(tracking.store.getState().session?.code).toBeUndefined();
    vi.advanceTimersByTime(5000);
    expect(clearWatch).toHaveBeenCalledWith(0);
    expect(tracking.store.getState().session).toBeNull();
    const callback = vi.mocked(navigator.geolocation.watchPosition).mock.calls[0][0];
    callback({ coords: point } as unknown as GeolocationPosition);
    expect(emit).not.toHaveBeenCalledWith("send-location", expect.anything());
  });
  it("scopes the live point to the requested report and clears on disconnect", () => {
    role = "relief";
    const tracking = createTrackingStore("relief");
    tracking.connect();
    expect(emit).not.toHaveBeenCalled();
    send("tracking-ready");
    expect(emit).toHaveBeenCalledWith("tracking-list");
    send("tracking-reports", [{ reportId: 1 }]);
    tracking.request(2);
    expect(emit).toHaveBeenCalledTimes(1);
    tracking.request(1);
    send("tracking-session", pending);
    send("receive-location", point);
    expect(tracking.store.getState().point).toBeNull();
    send("tracking-session", active);
    send("receive-location", { ...point, id: "other" });
    expect(tracking.store.getState().point).toBeNull();
    send("receive-location", point);
    expect(tracking.store.getState().point).toEqual(point);
    send("disconnect");
    expect(tracking.store.getState()).toMatchObject({ status: "closed", point: null, session: null, reports: null });
  });
});
