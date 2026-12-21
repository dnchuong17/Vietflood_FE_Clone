"use client";

import { useEffect, useState } from "react";
import { useStore } from "zustand";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { useAuthIdentity } from "@/features/auth/lib/use-auth-identity";
import { buildGoogleMapsDirectionsUrl, buildGoogleMapsPointUrl } from "../lib/tracking";
import type { TrackingRole } from "../lib/tracking-session";
import { createTrackingStore } from "../store/tracking-store";

export function LiveTrackingPanel() {
  const identity = useAuthIdentity();
  const role = identity?.role;
  if (!identity || (role !== "citizen" && role !== "relief")) return null;
  return <TrackingScreen key={`${role}:${identity.username}`} role={role} />;
}

function TrackingScreen({ role }: { role: TrackingRole }) {
  const [tracking] = useState(() => createTrackingStore(role));
  const [attempt, setAttempt] = useState(0);
  const { status, session, remaining, point, reports, hint, waiting } = useStore(tracking.store);
  useEffect(() => tracking.connect(), [tracking, attempt]);
  const citizen = role === "citizen";
  const active = session?.state === "active";

  return (
    <Card className="mx-auto w-full max-w-3xl">
      <CardHeader>
        <Badge>{status === "ready" ? "Đã kết nối" : status === "closed" ? "Mất kết nối" : "Đang kết nối…"}</Badge>
        <CardTitle>{citizen ? "Chia sẻ vị trí" : "Yêu cầu chia sẻ vị trí"}</CardTitle>
        <CardDescription>
          {citizen ? "Chỉ người cứu hộ bạn đồng ý mới nhận được vị trí trực tiếp."
            : "Chọn báo cáo được phân công. Bạn chỉ nhận vị trí sau khi người dân đồng ý."}
          {" "}Rời trang này sẽ kết thúc phiên.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {hint && <Alert><AlertDescription>{hint}</AlertDescription></Alert>}
        {status === "closed" && <Button onClick={() => setAttempt(value => value + 1)}>Kết nối lại</Button>}
        {status === "ready" && !session && (citizen ? (
          <p role="status">Đang chờ yêu cầu từ người cứu hộ. GPS chưa bật.</p>
        ) : (
          <>
            <Button variant="outline" disabled={waiting} onClick={tracking.refresh}>Làm mới danh sách</Button>
            {!reports && !hint && <p>Đang tải báo cáo…</p>}
            {reports?.length === 0 && <p>Chưa có báo cáo được phân công.</p>}
            {reports?.map(id => (
              <div key={id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <a className="font-bold underline" href={`/bao-cao/${id}`}>Báo cáo #{id}</a>
                <Button disabled={waiting} onClick={() => tracking.request(id)} aria-label={`Gửi yêu cầu cho báo cáo #${id}`}>Gửi yêu cầu</Button>
              </div>
            ))}
          </>
        ))}
        {session && (
          <section className="space-y-4 border-t pt-4 [overflow-wrap:anywhere]">
            <h2 className="text-xl font-bold">
              {active ? (citizen ? "Đang chia sẻ với" : "Đang theo dõi ·") : "Người cứu hộ:"} {session.rescuerName}
            </h2>
            <p>Báo cáo #{session.reportId} · Còn <strong className="tabular-nums">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</strong></p>
            {session.state === "pending" && (citizen ? (
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" disabled={waiting} onClick={() => tracking.respond("reject")}>Từ chối</Button>
                <Button disabled={waiting} onClick={() => tracking.respond("direct")}>Chia sẻ ngay</Button>
                <Button variant="outline" disabled={waiting} onClick={() => tracking.respond("code")}>Xác minh bằng mã</Button>
              </div>
            ) : <p>Đang chờ người dân đồng ý.</p>)}
            {session.state === "code" && (citizen ? (
              <>
                <p>Chỉ đọc mã này cho người cứu hộ trên qua cuộc gọi riêng. GPS chưa bật.</p>
                <strong className="text-3xl tracking-widest">{session.code}</strong>
              </>
            ) : (
              <TrackingCodeForm key={session.id} disabled={waiting} onVerify={tracking.verify} />
            ))}
            {active && !citizen && (point ? (
              <>
                <p>{point.latitude.toFixed(6)}, {point.longitude.toFixed(6)}
                  {point.accuracy !== undefined && ` (±${Math.round(point.accuracy)} m)`}
                  {" · "}{new Date(point.timestamp).toLocaleTimeString("vi-VN")}</p>
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" onClick={() => window.open(buildGoogleMapsPointUrl(point), "_blank", "noopener,noreferrer")}>Bản đồ</Button>
                  <Button onClick={() => window.open(buildGoogleMapsDirectionsUrl(point), "_blank", "noopener,noreferrer")}>Dẫn đường</Button>
                </div>
              </>
            ) : <p>Đang chờ vị trí GPS.</p>)}
            {(!citizen || session.state !== "pending") && (
              <Button variant="destructive" onClick={tracking.stop}>
                {active ? (citizen ? "Dừng chia sẻ" : "Dừng theo dõi") : "Hủy yêu cầu"}
              </Button>
            )}
          </section>
        )}
      </CardContent>
    </Card>
  );
}
function TrackingCodeForm({ disabled, onVerify }: { disabled: boolean; onVerify: (code: string) => void }) {
  const [code, setCode] = useState("");
  return <form className="flex flex-wrap items-end gap-3" onSubmit={event => {
    event.preventDefault();
    onVerify(String(new FormData(event.currentTarget).get("code")));
    setCode("");
  }}>
    <label className="grid min-w-0 gap-1">Mã xác minh
      <Input name="code" value={code} onChange={event => setCode(event.target.value)}
        inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} placeholder="6 chữ số" />
    </label>
    <Button type="submit" disabled={disabled}>Xác minh</Button>
  </form>;
}
