"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "zustand";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { buildGoogleMapsDirectionsUrl, buildGoogleMapsPointUrl } from "../lib/tracking";
import { distanceMeters } from "../lib/tracking-session";
import type { Tracking } from "../store/tracking-store";
import { TrackingMap } from "./tracking-map";
import { useTracking } from "./tracking-provider";

export function LiveTrackingPanel() {
  const tracking = useTracking();
  return tracking ? <TrackingScreen tracking={tracking} /> : null;
}

function TrackingScreen({ tracking }: { tracking: Tracking }) {
  const { status, session, remaining, point, own, paused, stale, reports, hint, gpsHint, waiting } = useStore(tracking.store);
  const citizen = tracking.role === "citizen";
  const active = session?.state === "active";
  const peerLabel = citizen ? "Người cứu hộ" : "Người cần hỗ trợ";
  const distance = point && own ? distanceMeters(own, point) : null;

  return (
    <Card className="mx-auto w-full max-w-3xl">
      <CardHeader>
        <Badge>{status === "ready" ? "Đã kết nối" : status === "closed" ? "Mất kết nối" : "Đang kết nối…"}</Badge>
        <CardTitle>{citizen ? "Chia sẻ vị trí" : "Yêu cầu chia sẻ vị trí"}</CardTitle>
        <CardDescription>
          {citizen ? "Chỉ người cứu hộ bạn đồng ý mới nhận được vị trí trực tiếp."
            : "Chọn báo cáo được phân công. Bạn chỉ nhận vị trí sau khi người dân đồng ý."}
          {" "}Phiên vẫn chạy khi bạn chuyển trang; đóng tab hoặc đăng xuất sẽ kết thúc.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === "connecting" && <p role="status">Đang kết nối dịch vụ vị trí. Nút gửi yêu cầu sẽ xuất hiện khi kết nối xong và có báo cáo đủ điều kiện.</p>}
        {status === "closed" && <p role="status">Chưa kết nối được dịch vụ vị trí. Hãy kết nối lại; hiện chưa thể gửi hoặc nhận yêu cầu. GPS không được bật.</p>}
        {hint && <Alert><AlertDescription>{hint}</AlertDescription></Alert>}
        {status === "closed" && <Button onClick={() => void tracking.reconnect()}>Kết nối lại</Button>}
        {status === "ready" && !session && (citizen ? (
          <p role="status">Đang chờ yêu cầu từ người cứu hộ. GPS chưa bật.</p>
        ) : (
          <>
            <Button variant="outline" disabled={waiting} onClick={tracking.refresh}>Làm mới danh sách</Button>
            {!reports && !hint && <p>Đang tải báo cáo…</p>}
            {reports?.length === 0 && <div role="status" className="space-y-2 text-sm">
              <p>Chưa có báo cáo được phân công.</p>
              <p>Mở một báo cáo đang chờ hỗ trợ và bấm <strong>Nhận hỗ trợ</strong> (hoặc nhờ quản trị viên gán), sau đó bấm Làm mới danh sách. Không thể gửi yêu cầu khi danh sách trống.</p>
              <Link className="font-bold underline" href="/cuu-tro">Xem báo cáo cần hỗ trợ</Link>
            </div>}
            {reports?.map(id => (
              <div key={id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <Link className="font-bold underline" href={`/bao-cao/${id}`}>Báo cáo #{id}</Link>
                <Button disabled={waiting} onClick={() => tracking.request(id)} aria-label={`Gửi yêu cầu cho báo cáo #${id}`}>Gửi yêu cầu vị trí</Button>
              </div>
            ))}
          </>
        ))}
        {session && (
          <section className="space-y-4 border-t pt-4 [overflow-wrap:anywhere]">
            {citizen && session.state === "pending" && <p role="status" className="font-semibold">Bạn có yêu cầu chia sẻ vị trí. Chọn cách đồng ý hoặc từ chối bên dưới.</p>}
            <h2 className="text-xl font-bold">
              {active && !citizen ? `Đang theo dõi báo cáo #${session.reportId}`
                : `${active ? "Đang chia sẻ với" : "Người cứu hộ:"} ${session.rescuerName}`}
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
            {active && (
              <div className="space-y-3">
                {paused && <p role="status" className="font-semibold">{paused === "self"
                  ? "Mất kết nối. Đang thử kết nối lại, phiên được giữ tối đa 2 phút."
                  : `${peerLabel} đang tạm mất kết nối. Phiên được giữ tối đa 2 phút.`}</p>}
                {gpsHint && <Alert><AlertDescription>{gpsHint}</AlertDescription></Alert>}
                {point ? (
                  <p>{peerLabel}: {point.latitude.toFixed(6)}, {point.longitude.toFixed(6)}
                    {point.accuracy !== undefined && ` (±${Math.round(point.accuracy)} m)`}
                    {" · "}{new Date(point.timestamp).toLocaleTimeString("vi-VN")}</p>
                ) : <p>{citizen ? "Đang chờ vị trí của người cứu hộ." : "Đang chờ vị trí GPS."}</p>}
                {stale && <p role="status" className="font-semibold">Vị trí này đã cũ, chưa có cập nhật mới.</p>}
                {distance !== null && <p>Khoảng cách đường chim bay: {distance >= 1000
                  ? `${(distance / 1000).toFixed(1)} km` : `${Math.round(distance)} m`}</p>}
                {(point || own) && <TrackingMap people={[
                  { point: own, label: "Bạn", color: "#2563eb" },
                  { point, label: peerLabel, color: "#dc2626" },
                ]} />}
                {point && <div className="flex flex-wrap gap-3">
                  <Button variant="outline" onClick={() => window.open(buildGoogleMapsPointUrl(point), "_blank", "noopener,noreferrer")}>Bản đồ</Button>
                  <Button onClick={() => window.open(buildGoogleMapsDirectionsUrl(point), "_blank", "noopener,noreferrer")}>Dẫn đường</Button>
                </div>}
              </div>
            )}
            {(!citizen || session.state !== "pending") && (
              <Button variant="destructive" onClick={tracking.stop}>
                {active ? (citizen ? "Dừng chia sẻ" : "Dừng theo dõi") : "Hủy yêu cầu"}
              </Button>
            )}
          </section>
        )}
        <section aria-labelledby="tracking-guide-title" data-testid="tracking-guide" className="space-y-3 [overflow-wrap:anywhere]">
          <h2 id="tracking-guide-title" className="text-base font-semibold">{citizen ? "Cách nhận và duyệt yêu cầu" : "Cách gửi yêu cầu vị trí"}</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {citizen ? <>
              <li>Giữ VietFlood đang mở. Yêu cầu từ đội cứu trợ sẽ hiện ngay, dù bạn đang ở trang nào.</li>
              <li>Nhờ người cứu hộ mở <strong>Yêu cầu vị trí</strong>, chọn báo cáo được phân công và bấm <strong>Gửi yêu cầu vị trí</strong>.</li>
              <li>Khi yêu cầu đến, kiểm tra người nhận và báo cáo. Chọn <strong>Chia sẻ ngay</strong>, <strong>Xác minh bằng mã</strong> hoặc <strong>Từ chối</strong> trong khung yêu cầu.</li>
            </> : <>
              <li>Nhận hỗ trợ báo cáo, rồi đề nghị người dân mở VietFlood trên web hoặc app.</li>
              <li>Trong danh sách báo cáo, chọn đúng báo cáo được phân công và bấm <strong>Gửi yêu cầu vị trí</strong>.</li>
              <li>Người dân sẽ thấy <strong>Chia sẻ ngay</strong>, <strong>Xác minh bằng mã</strong> và <strong>Từ chối</strong>. Nếu họ chọn mã, nhập mã 6 chữ số do họ cung cấp riêng.</li>
            </>}
          </ol>
          <p className="text-sm text-muted-foreground">GPS chưa bật chỉ vì mở trang. Chỉ bắt đầu chia sẻ sau khi người dân đồng ý và phiên được xác nhận; có thể dừng bất cứ lúc nào.</p>
        </section>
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
