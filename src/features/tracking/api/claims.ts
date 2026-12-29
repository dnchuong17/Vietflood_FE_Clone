import { apiPath, apiRequest, parseJsonResponse } from "../../auth/lib/api-client";

export type ReportClaim = {
  reportId: number;
  rescuerId: number;
  rescuerName: string;
  mine: boolean;
};

async function call<T>(path: string, method: string, body?: object): Promise<T> {
  const response = await apiRequest(apiPath(path), {
    method,
    cache: "no-store",
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  return parseJsonResponse<T>(response, "Không thể cập nhật người hỗ trợ báo cáo.");
}

export async function listClaims(): Promise<ReportClaim[]> {
  const rows = await call<unknown>("/reports/claims", "GET");
  if (!Array.isArray(rows)) throw new Error("Phản hồi danh sách hỗ trợ không hợp lệ.");
  return rows as ReportClaim[];
}
export const claimReport = (reportId: number) => call(`/reports/${reportId}/claim`, "POST");
export const assignClaim = (reportId: number, rescuerId: number) =>
  call(`/reports/${reportId}/claim`, "PUT", { rescuerId });
export const releaseClaim = (reportId: number) => call(`/reports/${reportId}/claim`, "DELETE");
