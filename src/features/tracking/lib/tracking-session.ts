export type TrackingRole = "citizen" | "relief";
export type Decision = "direct" | "code" | "reject";
export type Session = {
  id: string;
  reportId: number;
  rescuerName: string;
  state: "pending" | "code" | "active";
  expiresAt: number;
  code?: string;
  resumed?: boolean;
};
export type Point = {
  id: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp: number;
};

export const ended = {
  stopped: "Đã dừng chia sẻ.",
  expired: "Phiên đã hết hạn.",
  rejected: "Yêu cầu đã bị từ chối.",
  locked: "Đã hủy yêu cầu vì nhập sai mã quá nhiều lần.",
  disconnected: "Phiên kết thúc do mất kết nối.",
  revoked: "Quyền theo dõi đã bị thu hồi.",
  handled: "Phiên đang được xử lý trên một thiết bị hoặc tab khác.",
};
export const errors = {
  "invalid-code": "Mã không đúng. Vui lòng thử lại.",
  offline: "Người dân hiện không mở VietFlood. Hãy gọi cho họ rồi gửi lại yêu cầu.",
  busy: "Đã có phiên khác đang diễn ra.",
  "rate-limit": "Quá nhiều yêu cầu. Vui lòng thử lại sau.",
  denied: "Bạn không có quyền thực hiện thao tác này.",
  unavailable: "Dịch vụ tạm thời không khả dụng.",
};

export function validPoint(point: Point) {
  return Number.isFinite(point?.latitude) && Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180 &&
    Number.isFinite(point.timestamp) &&
    (point.accuracy === undefined || (Number.isFinite(point.accuracy) && point.accuracy >= 0));
}

// Require a local decision as well as a matching server confirmation.
export function acceptsSession(role: TrackingRole, current: Session | null,
  next: Session, decision: Decision | null, requested: number | null, now: number) {
  if (!next?.id || !Number.isFinite(next.expiresAt) || next.expiresAt <= now ||
      !Number.isSafeInteger(next.reportId) || !next.rescuerName) return false;
  if (!current) return next.state === "pending" && (role === "citizen" || next.reportId === requested);
  if (current.id !== next.id || current.reportId !== next.reportId ||
      current.rescuerName !== next.rescuerName || current.expiresAt <= now) return false;
  // Consent was already given for this exact session before the connection dropped.
  if (next.resumed) return current.state === "active" && next.state === "active";
  if (next.state === "code") return current.state === "pending" &&
    (role === "relief" || (decision === "code" && /^\d{6}$/.test(next.code ?? "")));
  return next.state === "active" && current.state !== "active" &&
    (role === "relief" || (current.state === "pending" ? decision === "direct" : decision === "code"));
}

/** Great-circle distance in metres. */
export function distanceMeters(a: Pick<Point, "latitude" | "longitude">, b: Pick<Point, "latitude" | "longitude">) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
