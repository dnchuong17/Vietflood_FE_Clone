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
  point: Point | null;
  remaining: number;
  hint: string;
  waiting: boolean;
};
const empty: State = {
  status: "connecting", reports: null, session: null, point: null,
  remaining: 0, hint: "", waiting: false,
};

// One screen owns one socket, one consent decision and at most one GPS watch.
export function createTrackingStore(role: TrackingRole) {
  const store = createStore<State>(() => empty);
  const { getState: get, setState: set } = store;
  let socket: Socket | undefined;
  let watch: number | undefined;
  let timer: number | undefined;
  let decision: Decision | null = null;
  let requested: number | null = null;

  function finish(hint: string, notify = false) {
    const id = get().session?.id;
    window.clearInterval(timer);
    if (watch !== undefined) navigator.geolocation.clearWatch(watch);
    watch = undefined;
    decision = null;
    requested = null;
    set({ session: null, point: null, remaining: 0, waiting: false, hint });
    if (notify && id && socket?.connected) socket.emit("tracking-stop", { id });
  }

  function close() {
    finish(ended.disconnected, true);
    socket?.removeAllListeners();
    socket?.disconnect();
    socket = undefined;
    set({ ...empty, status: "closed", hint: ended.disconnected });
  }

  function tick() {
    const session = get().session;
    if (!session) return;
    const remaining = Math.ceil((session.expiresAt - Date.now()) / 1000);
    if (remaining <= 0) finish(ended.expired, true);
    else set({ remaining });
  }

  function share(session: Session, sameAccount: () => boolean) {
    const unavailable = "Không lấy được vị trí GPS. Đã dừng chia sẻ.";
    if (!navigator.geolocation) return finish(unavailable, true);
    try {
      watch = navigator.geolocation.watchPosition(({ coords }) => {
        if (get().session !== session || !socket?.connected) return;
        if (!sameAccount()) return close();
        if (Date.now() >= session.expiresAt) return finish(ended.expired, true);
        const { latitude, longitude, accuracy } = coords;
        const payload = { id: session.id, latitude, longitude, accuracy };
        if (validPoint({ ...payload, timestamp: Date.now() })) socket.emit("send-location", payload);
      }, (error) => {
        if (get().session !== session) return;
        finish(error.code === 1 ? "Bạn đã từ chối quyền GPS. Đã dừng chia sẻ." : unavailable, true);
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
    } catch {
      finish(unavailable, true);
    }
  }

  function connect() {
    const token = getAccessToken();
    const identity = getAuthIdentity();
    const revision = getAuthSessionRevision();
    if (!token || identity?.role !== role) return close();
    function sameAccount() {
      const current = getAuthIdentity();
      return getAuthSessionRevision() === revision && current?.role === role && current.username === identity?.username;
    }
    let authenticated = token;
    let refreshing = false;
    set(empty);
    const client = io(`${new URL(API_BASE_URL, window.location.origin).origin}/tracking`, {
      auth: { token }, reconnection: false, transports: ["websocket"], forceNew: true,
    });
    socket = client;
    client.on("connect_error", close);
    client.on("disconnect", close);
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
        if (socket === client) close();
      } finally {
        refreshing = false;
      }
    });
    client.on("tracking-ready", () => {
      set({ status: "ready" });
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
      const session = { ...next, code: role === "citizen" && next.state === "code" ? next.code : undefined };
      set({ session, hint: "", waiting: false, point: null });
      window.clearInterval(timer);
      timer = window.setInterval(tick, 1000);
      tick();
      if (role === "citizen" && session.state === "active" && get().session === session) share(session, sameAccount);
    });
    client.on("receive-location", (point: Point) => {
      const { session } = get();
      if (role === "relief" && session?.state === "active" && session.id === point?.id &&
          session.expiresAt > Date.now() && validPoint(point)) set({ point });
    });
    client.on("tracking-ended", ({ id, reason }: { id: string; reason: keyof typeof ended }) => {
      if (get().session?.id === id) finish(ended[reason]);
    });
    client.on("tracking-error", ({ reason }: { reason: keyof typeof errors }) => {
      const hint = errors[reason] ?? errors.unavailable;
      if (get().session && reason !== "invalid-code") finish(hint, true);
      else {
        requested = null;
        set({ hint, waiting: false });
      }
    });
    window.addEventListener("pagehide", close);
    return () => {
      window.removeEventListener("pagehide", close);
      close();
    };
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

  return { store, connect, request, respond, verify,
    stop: () => finish(ended.stopped, true),
    refresh: () => { if (role === "relief" && socket?.connected && get().status === "ready") socket.emit("tracking-list"); },
  };
}
