import { io, type Socket } from "socket.io-client";
import { createStore } from "zustand/vanilla";
import { API_BASE_URL } from "../../../lib/api-config";
import { getAccessToken, getAuthIdentity, getAuthSessionRevision } from "../../auth/lib/auth-storage";
import { ensureFreshAccessToken } from "../../auth/lib/api-client";
import {
  acceptsSession, ended, errors, validPoint,
  type Decision, type Point, type Session, type TrackingRole,
} from "../lib/tracking-session";

type State = {
  status: "connecting" | "ready" | "closed";
  reports: number[] | null;
  session: Session | null;
  /** The other participant's position. */
  point: Point | null;
  /** This device's position, shown on the same map. */
  own: Point | null;
  paused: "self" | "peer" | null;
  /** The other participant has not sent an update for a while. */
  stale: boolean;
  remaining: number;
  hint: string;
  gpsHint: string;
  waiting: boolean;
};
const empty: State = {
  status: "connecting", reports: null, session: null, point: null, own: null,
  paused: null, stale: false, remaining: 0, hint: "", gpsHint: "", waiting: false,
};
export const RESEND_MS = 15_000;
const STALE_MS = 45_000;

// One tab owns one socket, one consent decision and at most one GPS watch.
export function createTrackingStore(role: TrackingRole) {
  const store = createStore<State>(() => empty);
  const { getState: get, setState: set } = store;
  let socket: Socket | undefined;
  let watch: number | undefined;
  let timer: number | undefined;
  let resend: number | undefined;
  let retry: number | undefined;
  let attempts = 0;
  // Local receipt time: comparing with the server clock would be skewed.
  let heard = 0;
  let decision: Decision | null = null;
  let requested: number | null = null;
  let sameAccount: () => boolean = () => false;
  let disposed = true;

  function stopGps() {
    if (watch !== undefined) navigator.geolocation.clearWatch(watch);
    watch = undefined;
    window.clearInterval(resend);
    resend = undefined;
  }

  function finish(hint: string, notify = false) {
    const id = get().session?.id;
    window.clearInterval(timer);
    stopGps();
    decision = null;
    requested = null;
    set({ session: null, point: null, own: null, paused: null, stale: false, remaining: 0, waiting: false, hint, gpsHint: "" });
    if (notify && id && socket?.connected) socket.emit("tracking-stop", { id });
  }

  function release() {
    socket?.removeAllListeners();
    socket?.disconnect();
    socket = undefined;
  }

  /** Deliberate end: tells the server, so nothing is held open for a reconnect. */
  function close() {
    window.clearTimeout(retry);
    finish(ended.disconnected, true);
    release();
    set({ ...empty, status: "closed", hint: ended.disconnected });
  }

  /** Unexpected loss: stop GPS, keep an approved session to resume, and reconnect. */
  function lost() {
    release();
    const { session } = get();
    if (session?.state === "active" && session.expiresAt > Date.now()) {
      stopGps();
      set({ status: "closed", paused: "self", point: null, reports: null, waiting: false, hint: "" });
    } else {
      window.clearInterval(timer);
      finish(session ? ended.disconnected : "");
      set({ status: "closed", reports: null, hint: ended.disconnected });
    }
    window.clearTimeout(retry);
    retry = window.setTimeout(() => void reconnect(), Math.min(30_000, 1000 * 2 ** attempts++));
  }

  async function reconnect() {
    window.clearTimeout(retry);
    if (disposed || socket) return;
    try {
      await ensureFreshAccessToken(false);
    } catch {
      /* open() rejects an unusable token; the next attempt tries again. */
    }
    if (!disposed && !socket) open();
  }

  function tick() {
    const session = get().session;
    if (!session) return;
    const remaining = Math.ceil((session.expiresAt - Date.now()) / 1000);
    if (remaining <= 0) finish(ended.expired, true);
    else set({ remaining, stale: !!get().point && Date.now() - heard > STALE_MS });
  }

  function send() {
    const { session, own, paused } = get();
    if (!socket?.connected || session?.state !== "active" || paused === "self" || !own) return;
    if (!sameAccount()) return close();
    if (Date.now() >= session.expiresAt) return finish(ended.expired, true);
    const { latitude, longitude, accuracy } = own;
    socket.emit("send-location", { id: session.id, latitude, longitude, accuracy });
  }

  function share(id: string) {
    const unavailable = "Không lấy được vị trí GPS. Đã dừng chia sẻ.";
    const citizen = role === "citizen";
    const current = () => get().session?.id === id && get().session?.state === "active";
    // Only the person asking for help can end the session by refusing GPS.
    const fail = (denied: boolean) => {
      if (!current()) return;
      if (citizen && denied) return finish("Bạn đã từ chối quyền GPS. Đã dừng chia sẻ.", true);
      set({ gpsHint: denied
        ? "Bạn chưa cho phép GPS nên người dân không thấy vị trí của bạn."
        : "Chưa lấy được GPS của thiết bị này. Đang thử lại…" });
    };
    stopGps();
    if (!navigator.geolocation) {
      if (citizen) return finish(unavailable, true);
      return set({ gpsHint: "Trình duyệt không hỗ trợ GPS nên người dân không thấy vị trí của bạn." });
    }
    try {
      watch = navigator.geolocation.watchPosition(({ coords }) => {
        if (!current() || !socket?.connected) return;
        const { latitude, longitude, accuracy } = coords;
        const own = { id, latitude, longitude, accuracy, timestamp: Date.now() };
        if (!validPoint(own)) return;
        set({ own, gpsHint: "" });
        send();
      }, (error) => fail(error.code === 1), { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
      // A person standing still must stay visible even if one update is lost.
      resend = window.setInterval(send, RESEND_MS);
    } catch {
      if (citizen) finish(unavailable, true);
      else fail(false);
    }
  }

  function open() {
    const token = getAccessToken();
    if (!token || getAuthIdentity()?.role !== role || !sameAccount()) return close();
    let authenticated = token;
    let refreshing = false;
    set({ status: "connecting" });
    const client = io(`${new URL(API_BASE_URL, window.location.origin).origin}/tracking`, {
      auth: { token }, reconnection: false, transports: ["websocket"], forceNew: true,
    });
    socket = client;
    client.on("connect_error", lost);
    client.on("disconnect", lost);
    client.on("tracking-refresh", async () => {
      if (refreshing || !client.connected) return;
      if (!sameAccount()) return close();
      refreshing = true;
      try {
        if (getAccessToken() === authenticated) await ensureFreshAccessToken(true);
        if (socket !== client || !client.connected) return;
        const fresh = getAccessToken();
        if (!fresh || fresh === authenticated || !sameAccount()) return close();
        authenticated = fresh;
        client.emit("tracking-auth", { token: fresh });
      } catch {
        if (socket === client) lost();
      } finally {
        refreshing = false;
      }
    });
    client.on("tracking-ready", () => {
      attempts = 0;
      const { session, paused } = get();
      set({ status: "ready", hint: paused === "self" ? "" : get().hint === ended.disconnected ? "" : get().hint });
      if (session && paused === "self") client.emit("tracking-resume", { id: session.id });
      if (role === "relief") client.emit("tracking-list");
    });
    client.on("tracking-reports", (rows: { reportId: number }[]) => {
      if (role === "relief" && Array.isArray(rows)) {
        set({ reports: [...new Set(rows.map(row => row?.reportId).filter(Number.isSafeInteger))] });
      }
    });
    client.on("tracking-session", (next: Session) => {
      if (!sameAccount()) return close();
      if (get().status !== "ready" || !acceptsSession(role, get().session, next, decision, requested, Date.now())) return;
      const session = { ...next, resumed: undefined, code: role === "citizen" && next.state === "code" ? next.code : undefined };
      set({ session, hint: "", waiting: false, point: null, paused: null });
      window.clearInterval(timer);
      timer = window.setInterval(tick, 1000);
      tick();
      if (session.state === "active" && get().session === session) share(session.id);
    });
    client.on("tracking-paused", ({ id }: { id: string }) => {
      if (get().session?.id === id) set({ paused: "peer" });
    });
    client.on("tracking-resumed", ({ id }: { id: string }) => {
      if (get().session?.id !== id) return;
      set({ paused: null });
      send();
    });
    client.on("receive-location", (point: Point) => {
      const { session } = get();
      if (session?.state === "active" && session.id === point?.id &&
          session.expiresAt > Date.now() && validPoint(point)) {
        heard = Date.now();
        set({ point, paused: null, stale: false });
      }
    });
    client.on("tracking-ended", ({ id, reason }: { id: string; reason: keyof typeof ended }) => {
      if (get().session?.id === id) finish(ended[reason] ?? ended.disconnected);
    });
    client.on("tracking-error", ({ reason }: { reason: keyof typeof errors }) => {
      const hint = errors[reason] ?? errors.unavailable;
      if (get().session && reason !== "invalid-code") finish(hint, true);
      else {
        requested = null;
        set({ hint, waiting: false });
      }
    });
  }

  function connect() {
    const identity = getAuthIdentity();
    const revision = getAuthSessionRevision();
    sameAccount = () => {
      const current = getAuthIdentity();
      return getAuthSessionRevision() === revision && current?.role === role && current.username === identity?.username;
    };
    disposed = false;
    attempts = 0;
    set(empty);
    const dispose = () => {
      window.removeEventListener("pagehide", close);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("online", resume);
      disposed = true;
      close();
    };
    const resume = () => void reconnect();
    window.addEventListener("pagehide", close);
    window.addEventListener("pageshow", resume);
    window.addEventListener("online", resume);
    open();
    return dispose;
  }

  function request(reportId: number) {
    if (role !== "relief" || !socket?.connected || get().status !== "ready" ||
        !get().reports?.includes(reportId) || get().waiting || get().session) return;
    requested = reportId;
    set({ waiting: true, hint: "" });
    socket.emit("tracking-request", { reportId });
  }

  function respond(choice: Decision) {
    const { session, waiting } = get();
    if (role !== "citizen" || session?.state !== "pending" || waiting || !socket?.connected) return;
    decision = choice;
    set({ waiting: true });
    socket.emit("tracking-respond", { id: session.id, decision });
  }

  function verify(code: string) {
    const { session, waiting } = get();
    if (role !== "relief" || session?.state !== "code" || waiting || !socket?.connected || !/^\d{6}$/.test(code)) return;
    set({ waiting: true, hint: "" });
    socket.emit("tracking-verify", { id: session.id, code });
  }

  return { role, store, connect, request, respond, verify, reconnect,
    stop: () => finish(ended.stopped, true),
    refresh: () => { if (role === "relief" && socket?.connected && get().status === "ready") socket.emit("tracking-list"); },
  };
}
export type Tracking = ReturnType<typeof createTrackingStore>;
