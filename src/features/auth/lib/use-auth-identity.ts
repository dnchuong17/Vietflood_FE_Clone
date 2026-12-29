"use client";

import { useEffect } from "react";

import {
  accessExpiry, clearAuthTokens, getAccessToken, getRefreshToken, getAuthIdentity,
  type AuthIdentity,
} from "@/features/auth/lib/auth-storage";
import { ensureFreshAccessToken } from "./api-client";
import { useAuthStore } from "@/features/auth/store/auth-store";

// The header and page share one expiry timer and one restoration attempt.
let subscribers = 0;
let timer: number | undefined;

function reconcileSession() {
  window.clearTimeout(timer);
  const token = getAccessToken();
  const expiry = accessExpiry(token);
  if (token && expiry !== null && expiry <= Date.now()) {
    if (!getRefreshToken()) {
      clearAuthTokens();
      return;
    }
    useAuthStore.setState({ identity: null, hasRestoredIdentity: false });
    // A successful refresh publishes the new identity. On a temporary failure
    // keep the credentials for a later attempt, but never render stale data.
    void ensureFreshAccessToken(true).catch(() => {
      if (getAccessToken() === token) useAuthStore.getState().refreshIdentity(getAuthIdentity);
    });
    return;
  }
  const identity = useAuthStore.getState().refreshIdentity(getAuthIdentity);
  if (identity && expiry !== null) {
    timer = window.setTimeout(reconcileSession, Math.min(expiry - Date.now(), 2_147_483_647));
  }
}

function subscribeSession() {
  if (++subscribers === 1) {
    window.addEventListener("storage", reconcileSession);
    window.addEventListener("pageshow", reconcileSession);
    window.addEventListener("vietflood-auth-change", reconcileSession);
    reconcileSession();
  }
  return () => {
    if (--subscribers !== 0) return;
    window.clearTimeout(timer);
    window.removeEventListener("storage", reconcileSession);
    window.removeEventListener("pageshow", reconcileSession);
    window.removeEventListener("vietflood-auth-change", reconcileSession);
  };
}

export function useAuthIdentityState(): {
  identity: AuthIdentity | null;
  hasRestoredIdentity: boolean;
} {
  const identity = useAuthStore((state) => state.identity);
  const hasRestoredIdentity = useAuthStore((state) => state.hasRestoredIdentity);

  useEffect(subscribeSession, []);

  return { identity, hasRestoredIdentity };
}

export function useAuthIdentity(): AuthIdentity | null {
  return useAuthIdentityState().identity;
}
