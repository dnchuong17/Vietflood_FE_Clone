import type { SignInResponse } from "../types/auth";
import { useAuthStore } from "../store/auth-store";
import { normalizeRole, type UserRole } from "./roles";

const ACCESS_TOKEN_KEY = "vietflood_access_token";
const REFRESH_TOKEN_KEY = "vietflood_refresh_token";
const ACCESS_TOKEN_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24; // 1 day
const REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

type TokenPayload = {
  username?: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  exp?: number;
};

export type AuthIdentity = {
  username: string;
  displayName: string;
  initials: string;
  role?: UserRole;
};

let cachedIdentityToken: string | null = null;
let cachedIdentity: AuthIdentity | null = null;
let sessionRevision = 0;

export function getAuthSessionRevision(): number {
  return sessionRevision;
}

function setCookie(name: string, value: string, maxAgeSeconds: number): void {
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax`;
}

function getCookie(name: string): string | null {
  const encodedName = `${encodeURIComponent(name)}=`;
  const cookies = document.cookie ? document.cookie.split(";") : [];

  for (const cookie of cookies) {
    const trimmed = cookie.trim();
    if (trimmed.startsWith(encodedName)) {
      try { return decodeURIComponent(trimmed.slice(encodedName.length)); } catch { return null; }
    }
  }

  return null;
}

function clearCookie(name: string): void {
  document.cookie = `${encodeURIComponent(name)}=; Max-Age=0; Path=/; SameSite=Lax`;
}

function emitAuthChange(): void {
  window.dispatchEvent(new Event("vietflood-auth-change"));
}

function refreshAuthStoreFromStorage(): void {
  useAuthStore.getState().refreshIdentity(getAuthIdentity);
}

export function persistAuthTokens(tokens: SignInResponse): void {
  if (typeof window === "undefined") {
    return;
  }

  sessionRevision += 1;
  setCookie(
    ACCESS_TOKEN_KEY,
    tokens.accessToken,
    ACCESS_TOKEN_COOKIE_MAX_AGE_SECONDS,
  );
  // Backward-compatible fallback for old sessions.
  window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);

  if (tokens.refresh_token) {
    setCookie(
      REFRESH_TOKEN_KEY,
      tokens.refresh_token,
      REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS,
    );
  } else {
    clearCookie(REFRESH_TOKEN_KEY);
  }
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);

  refreshAuthStoreFromStorage();
  emitAuthChange();
}

export function clearAuthTokens(): void {
  if (typeof window === "undefined") {
    return;
  }

  sessionRevision += 1;
  clearCookie(ACCESS_TOKEN_KEY);
  clearCookie(REFRESH_TOKEN_KEY);
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  refreshAuthStoreFromStorage();
  emitAuthChange();
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return (
    getCookie(ACCESS_TOKEN_KEY) ?? window.localStorage.getItem(ACCESS_TOKEN_KEY)
  );
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return (
    getCookie(REFRESH_TOKEN_KEY) ?? window.localStorage.getItem(REFRESH_TOKEN_KEY)
  );
}

export function updateAccessToken(accessToken: string): void {
  if (typeof window === "undefined") {
    return;
  }

  setCookie(ACCESS_TOKEN_KEY, accessToken, ACCESS_TOKEN_COOKIE_MAX_AGE_SECONDS);
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  refreshAuthStoreFromStorage();
  emitAuthChange();
}

export function updateRefreshToken(refreshToken: string): void {
  if (typeof window === "undefined") {
    return;
  }

  setCookie(
    REFRESH_TOKEN_KEY,
    refreshToken,
    REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS,
  );
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  emitAuthChange();
}

function decodeTokenPayload(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length < 2) {
    return null;
  }

  try {
    const normalizedBase64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const paddedBase64 = normalizedBase64.padEnd(
      Math.ceil(normalizedBase64.length / 4) * 4,
      "=",
    );
    const bytes = Uint8Array.from(atob(paddedBase64), char => char.charCodeAt(0));
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const payload = JSON.parse(decoded) as TokenPayload;

    return payload;
  } catch {
    return null;
  }
}

function createInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "U";
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";

  return `${first}${second}`.toUpperCase();
}

export function accessExpiry(token = getAccessToken()): number | null {
  const exp = token ? decodeTokenPayload(token)?.exp : undefined;
  if (exp === undefined) return null;
  return typeof exp === "number" && Number.isFinite(exp) ? exp * 1000 : 0;
}

export function getAuthIdentity(token = getAccessToken()): AuthIdentity | null {
  if (!token || (accessExpiry(token) ?? Infinity) <= Date.now()) {
    cachedIdentityToken = null;
    cachedIdentity = null;
    return null;
  }

  if (cachedIdentityToken === token) {
    return cachedIdentity;
  }

  const payload = decodeTokenPayload(token);
  const role = normalizeRole(payload?.role);
  if (!role || typeof payload?.username !== "string" || !payload.username.trim()) {
    cachedIdentityToken = token;
    cachedIdentity = null;
    return null;
  }

  const fullName =
    `${payload.first_name ?? ""} ${payload.last_name ?? ""}`.trim();
  const displayName = fullName.length > 0 ? fullName : payload.username;

  cachedIdentityToken = token;
  cachedIdentity = {
    username: payload.username,
    displayName,
    initials: createInitials(displayName),
    role,
  };

  return cachedIdentity;
}

/**
 * Check if the access token has already expired
 */
export function isAccessTokenExpired(): boolean {
  return isAccessTokenExpiringSoon(0);
}

export function isAccessTokenExpiringSoon(bufferSeconds = 60): boolean {
  const token = getAccessToken();
  return !token || (accessExpiry(token) ?? Infinity) <= Date.now() + bufferSeconds * 1000;
}
