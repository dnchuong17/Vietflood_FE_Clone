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
const position = { coords: { latitude: 10, longitude: 106, accuracy: 4 } } as unknown as GeolocationPosition;
function start(as: "citizen" | "relief", expiresAt = 600_000) {
  role = as;
  const tracking = createTrackingStore(as);
  const dispose = tracking.connect();
  send("tracking-ready");
  if (as === "relief") {
    send("tracking-reports", [{ reportId: 1 }]);
    tracking.request(1);
  }
  send("tracking-session", { ...pending, expiresAt });
  if (as === "citizen") tracking.respond("direct");
  send("tracking-session", { ...active, expiresAt });
  return { tracking, dispose };
}
const gps = () => vi.mocked(navigator.geolocation.watchPosition).mock.calls.at(-1)! as unknown as
  [PositionCallback, PositionErrorCallback];
const sent = () => emit.mock.calls.filter(([event]) => event === "send-location").length;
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
  vi.stubGlobal("window", { location: { origin: "http://localhost" }, setInterval, clearInterval, setTimeout, clearTimeout,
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
  it("scopes the live point to the requested report and erases it on connection loss", () => {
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
    expect(tracking.store.getState()).toMatchObject({ status: "closed", paused: "self", point: null, reports: null });
  });
});

describe("two-way sharing and recovery", () => {
  it("sends the rescuer's position too and repeats it while standing still", () => {
    start("relief");
    gps()[0](position);
    expect(emit).toHaveBeenLastCalledWith("send-location", { id: "a", latitude: 10, longitude: 106, accuracy: 4 });
    vi.advanceTimersByTime(30_000);
    expect(sent()).toBe(3);
  });
  it("keeps a session through transient GPS errors, ending only when the citizen refuses", () => {
    const { tracking } = start("citizen");
    gps()[1]({ code: 3 } as GeolocationPositionError);
    expect(tracking.store.getState().session?.state).toBe("active");
    expect(tracking.store.getState().gpsHint).toContain("Đang thử lại");
    gps()[1]({ code: 1 } as GeolocationPositionError);
    expect(tracking.store.getState().session).toBeNull();
    expect(emit).toHaveBeenLastCalledWith("tracking-stop", { id: "a" });
  });
  it("never ends the session because the rescuer refused GPS", () => {
    const { tracking } = start("relief");
    gps()[1]({ code: 1 } as GeolocationPositionError);
    expect(tracking.store.getState().session?.state).toBe("active");
  });
  it("stops GPS on a drop, reconnects, and restarts only after the server confirms the resume", async () => {
    const { tracking } = start("citizen");
    send("disconnect");
    expect(clearWatch).toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalledWith("tracking-stop", expect.anything());
    await vi.advanceTimersByTimeAsync(1000);
    send("tracking-ready");
    expect(emit).toHaveBeenLastCalledWith("tracking-resume", { id: "a" });
    expect(watchPosition).toHaveBeenCalledTimes(1);
    send("tracking-session", { ...active, expiresAt: 600_000 });
    expect(watchPosition).toHaveBeenCalledTimes(1);
    send("tracking-session", { ...active, expiresAt: 600_000, resumed: true });
    expect(watchPosition).toHaveBeenCalledTimes(2);
    expect(tracking.store.getState().paused).toBeNull();
  });
  it("ends deliberately on logout or page close, leaving nothing to resume", async () => {
    const { tracking, dispose } = start("citizen");
    dispose();
    expect(emit).toHaveBeenLastCalledWith("tracking-stop", { id: "a" });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(tracking.store.getState()).toMatchObject({ status: "closed", session: null });
  });
});
