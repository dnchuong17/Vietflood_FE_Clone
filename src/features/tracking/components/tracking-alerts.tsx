"use client";

import { Modal } from "antd";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "zustand";

import { Button } from "@/components/ui/button";
import { useTracking } from "./tracking-provider";
import type { Tracking } from "../store/tracking-store";

/** Consent prompt and live-session reminder on every page except the tracking screen. */
export function TrackingAlerts() {
  const tracking = useTracking();
  const pathname = usePathname();
  return tracking && pathname !== "/theo-doi" ? <Alerts tracking={tracking} /> : null;
}

function Alerts({ tracking }: { tracking: Tracking }) {
  const { session, waiting, paused } = useStore(tracking.store);
  if (!session) return null;
  const isCitizen = tracking.role === "citizen";
  if (isCitizen && session.state !== "active") {
    return (
      <Modal open closable={false} mask={{ closable: false }} keyboard={false} footer={null}
        title="Yêu cầu chia sẻ vị trí">
        <p className="[overflow-wrap:anywhere]">
          <strong>{session.rescuerName}</strong> muốn biết vị trí của bạn cho báo cáo #{session.reportId}.
        </p>
        {session.state === "pending" ? (
          <>
            <p>GPS chưa bật. Chỉ đồng ý nếu bạn biết người cứu hộ này.</p>
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="outline" disabled={waiting} onClick={() => tracking.respond("reject")}>Từ chối</Button>
              <Button variant="outline" disabled={waiting} onClick={() => tracking.respond("code")}>Xác minh bằng mã</Button>
              <Button disabled={waiting} onClick={() => tracking.respond("direct")}>Chia sẻ ngay</Button>
            </div>
          </>
        ) : (
          <>
            <p>Chỉ đọc mã này cho người cứu hộ trên qua cuộc gọi riêng. GPS chưa bật.</p>
            <p><strong className="text-3xl tracking-widest">{session.code}</strong></p>
            <div className="flex justify-end">
              <Button variant="destructive" onClick={tracking.stop}>Hủy yêu cầu</Button>
            </div>
          </>
        )}
      </Modal>
    );
  }
  const text = session.state === "active"
    ? paused ? "Phiên vị trí đang tạm dừng, chờ kết nối lại…"
      : isCitizen ? `Đang chia sẻ vị trí với ${session.rescuerName}`
        : `Đang theo dõi báo cáo #${session.reportId}`
    : session.state === "code" ? "Người dân đã tạo mã xác minh" : "Đang chờ người dân đồng ý";
  return (
    <aside aria-label="Phiên vị trí đang mở"
      className="fixed inset-x-3 bottom-[calc(var(--mobile-tab-height,6rem)+env(safe-area-inset-bottom)+0.5rem)] z-30 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 shadow-lg lg:bottom-4">
      <p role="status" className="min-w-0 flex-1 basis-48 font-semibold [overflow-wrap:anywhere]">{text}</p>
      <Button asChild variant="outline" size="sm"><Link href="/theo-doi">Xem</Link></Button>
      <Button variant="destructive" size="sm" onClick={tracking.stop}>Dừng</Button>
    </aside>
  );
}
