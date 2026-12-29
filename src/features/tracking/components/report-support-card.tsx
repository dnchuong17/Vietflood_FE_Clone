"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useStore } from "zustand";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listUsers, type ManagedUser } from "@/features/users/api/users";
import { assignClaim, claimReport, listClaims, releaseClaim, type ReportClaim } from "../api/claims";
import type { Tracking } from "../store/tracking-store";
import { useTracking } from "./tracking-provider";

/** Who is helping this report, and the entry point for requesting the owner's position. */
export function ReportSupportCard({ reportId, admin, closed }: { reportId: number; admin: boolean; closed: boolean }) {
  const tracking = useTracking();
  const [claim, setClaim] = useState<ReportClaim | null>(null);
  const [rescuers, setRescuers] = useState<ManagedUser[]>([]);
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const rows = await listClaims();
    setClaim(rows.find(row => row.reportId === reportId) ?? null);
  }, [reportId]);

  const run = useCallback(async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể cập nhật người hỗ trợ.");
    }
    try {
      await load();
      tracking?.refresh();
    } catch {
      setError("Chưa tải được thông tin người hỗ trợ.");
    } finally {
      setBusy(false);
    }
  }, [load, tracking]);

  useEffect(() => { void run(async () => {
    if (admin) setRescuers((await listUsers()).filter(user => user.role === "relief"));
  }); }, [admin, run]);

  return (
    <Card>
      <CardHeader><CardTitle>Người hỗ trợ và vị trí</CardTitle></CardHeader>
      <CardContent className="space-y-3 [overflow-wrap:anywhere]">
        {error && <Alert><AlertDescription>{error}</AlertDescription></Alert>}
        <p role="status">{claim
          ? claim.mine ? "Bạn đang hỗ trợ báo cáo này." : `${claim.rescuerName} đang hỗ trợ báo cáo này.`
          : closed ? "Báo cáo đã đóng." : "Chưa có người nhận hỗ trợ."}</p>
        {admin ? (
          <div className="flex flex-wrap items-center gap-3">
            <Select value={choice} onValueChange={setChoice}>
              <SelectTrigger aria-label="Chọn người cứu hộ" className="min-w-48"><SelectValue placeholder="Chọn người cứu hộ" /></SelectTrigger>
              <SelectContent>
                {rescuers.map(user => <SelectItem key={user.id} value={String(user.id)}>
                  {[user.last_name, user.middle_name, user.first_name].filter(Boolean).join(" ") || user.username}
                </SelectItem>)}
              </SelectContent>
            </Select>
            <Button disabled={busy || closed || !choice} onClick={() => void run(() => assignClaim(reportId, Number(choice)))}>Gán hỗ trợ</Button>
            {claim && <Button variant="outline" disabled={busy} onClick={() => void run(() => releaseClaim(reportId))}>Gỡ người hỗ trợ</Button>}
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {!claim && !closed && <Button disabled={busy} onClick={() => void run(() => claimReport(reportId))}>Nhận hỗ trợ</Button>}
            {claim?.mine && <Button variant="outline" disabled={busy} onClick={() => void run(() => releaseClaim(reportId))}>Bỏ nhận</Button>}
          </div>
        )}
        {tracking && !closed && <RequestLocation tracking={tracking} reportId={reportId} />}
      </CardContent>
    </Card>
  );
}

function RequestLocation({ tracking, reportId }: { tracking: Tracking; reportId: number }) {
  const { status, reports, session, waiting, hint } = useStore(tracking.store);
  if (!reports?.includes(reportId)) return null;
  return (
    <div className="space-y-2 border-t pt-3">
      {hint && <p role="status">{hint}</p>}
      {session ? (
        <Button asChild variant="outline"><Link href="/theo-doi">Mở phiên vị trí đang chạy</Link></Button>
      ) : (
        <Button disabled={status !== "ready" || waiting} onClick={() => tracking.request(reportId)}>Yêu cầu vị trí</Button>
      )}
    </div>
  );
}
