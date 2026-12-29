"use client";

import { Layout } from "antd";
import type { ReactNode } from "react";

import { SiteHeader, StaffNavigation } from "@/components/navigation/site-header";
import { normalizeRole } from "@/features/auth/lib/roles";
import { useAuthIdentity } from "@/features/auth/lib/use-auth-identity";
import { TrackingAlerts } from "@/features/tracking/components/tracking-alerts";
import { TrackingProvider } from "@/features/tracking/components/tracking-provider";

export default function PublicLayout({ children }: { children: ReactNode }) {
  const role = normalizeRole(useAuthIdentity()?.role);
  const staff = role === "admin" || role === "relief";

  return (
    <TrackingProvider>
    <Layout hasSider={staff} className="relative h-dvh overflow-hidden bg-background!">
      <a href="#main-content" className="skip-link">Chuyển đến nội dung chính</a>
      <div className="fixed inset-x-0 top-0 z-40">
        <SiteHeader hasSidebar={staff} />
      </div>
      {staff ? <StaffNavigation role={role} /> : null}
      <div className="h-full min-w-0 flex-1 overflow-y-auto" data-motion-scroller>
        {children}
      </div>
      <TrackingAlerts />
    </Layout>
    </TrackingProvider>
  );
}
