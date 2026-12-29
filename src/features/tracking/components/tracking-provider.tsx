"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";

import { useAuthIdentity } from "@/features/auth/lib/use-auth-identity";
import { createTrackingStore, type Tracking } from "../store/tracking-store";

const TrackingContext = createContext<Tracking | null>(null);

/** Keeps one tracking connection per signed-in tab, across page navigation. */
export function TrackingProvider({ children }: { children: ReactNode }) {
  const identity = useAuthIdentity();
  const role = identity?.role === "citizen" || identity?.role === "relief" ? identity.role : null;
  const account = role ? `${role}:${identity?.username}` : "";
  const tracking = useMemo(
    () => (account ? createTrackingStore(account.split(":")[0] as "citizen" | "relief") : null),
    [account],
  );
  useEffect(() => tracking?.connect(), [tracking]);
  return <TrackingContext.Provider value={tracking}>{children}</TrackingContext.Provider>;
}

export function useTracking() {
  return useContext(TrackingContext);
}
