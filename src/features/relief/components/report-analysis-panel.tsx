"use client";

import { Card, Col, Progress, Row, Statistic } from "antd";
import { Button } from "@/components/ui/button";
import { ChartBarIcon, DocumentTextIcon, CheckCircleIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { Badge } from "@/components/ui/badge";
import type { ReportStatus } from "@/features/reports/api/reports";
import { getReportStatusLabel } from "@/features/reports/lib/status";
import type { ReportAnalysis } from "../lib/report-analysis";
import type { ReportAreas } from "../lib/report-areas";
import { ReportAreaChart } from "./report-area-chart";
import { ReportTrendChart } from "./report-trend-chart";

const number = new Intl.NumberFormat("vi-VN");
const statusOrder = ["pending", "verified", "resolved", "rejected"] as const;

type Props = {
  analysis: ReportAnalysis;
  areas: ReportAreas;
  selectedArea: string | null;
  onSelectArea: (key: string | null) => void;
  totalLoaded: number;
  isFiltered: boolean;
  selectedLocation: string | null;
  selectedStatus: ReportStatus | "all";
  onSelectLocation: (key: string) => void;
  onSelectStatus: (status: ReportStatus) => void;
};

/** Read-only projections of the same report collection as the original list. */
export function ReportAnalysisPanel({ analysis, areas, selectedArea, onSelectArea, totalLoaded, isFiltered, selectedLocation, selectedStatus, onSelectLocation, onSelectStatus }: Props) {
  const days = analysis.days.slice(-7);
  const priorityLocations = [...analysis.locations].sort((a, b) => b.reports.length - a.reports.length || b.open - a.open || a.key.localeCompare(b.key, "vi"));
  const metrics = [
    { id: "total", label: "Báo cáo không lặp ID", value: analysis.total, hint: isFiltered ? `Trong ${number.format(totalLoaded)} báo cáo đã tải` : "Toàn bộ dữ liệu đã tải", icon: DocumentTextIcon, tone: "text-primary" },
    { id: "open", label: "Chưa hoàn tất", value: analysis.open, hint: "Chờ xử lý + đã xác minh", icon: ChartBarIcon, tone: "text-primary" },
    { id: "resolved", label: "Đã xử lý", value: analysis.statuses.resolved, hint: "Báo cáo có trạng thái đã xử lý", icon: CheckCircleIcon, tone: "text-success" },
    { id: "locations", label: "Điểm được định danh", value: analysis.locations.length, hint: `${number.format(analysis.unknownLocationReports)} báo cáo thiếu vị trí cụ thể`, icon: MapPinIcon, tone: "text-primary" },
  ];

  return <section data-testid="report-analysis-panel" aria-labelledby="report-analysis-title" className="space-y-5 [&_button]:min-h-11">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 id="report-analysis-title" className="text-base font-semibold">Phân tích nhanh</h3>
        <p className="mt-1 text-sm text-muted-foreground">{isFiltered ? "Theo bộ lọc đã áp dụng" : "Tất cả báo cáo đã tải"} · Không phụ thuộc phân trang danh sách</p>
      </div>
      <Badge variant="outline">Quản trị · Chỉ đọc</Badge>
    </div>
    <Row gutter={[12, 12]}>
      {metrics.map(({ id, label, value, hint, icon: Icon, tone }) => (
        <Col key={id} span={12} xl={6} className="min-w-0">
          <Card size="small" className="atlas-metric h-full" styles={{ body: { borderTop: `3px solid ${id === "resolved" ? "var(--success)" : id === "locations" ? "var(--atlas-teal)" : "var(--primary)"}`, borderRadius: "inherit" } }}>
            <Statistic title={<span className="flex items-center justify-between gap-1 text-sm text-muted-foreground">
              {label}<Icon className={`hidden size-5 shrink-0 sm:block ${tone}`} aria-hidden="true" />
            </span>} value={value} formatter={() => <span className="font-semibold tabular-nums" data-testid={`analysis-${id}`}>{number.format(value)}</span>} />
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{hint}</p>
          </Card>
        </Col>
      ))}
    </Row>

    <ReportAreaChart areas={areas} total={analysis.total} selectedArea={selectedArea} onSelectArea={onSelectArea} />

    <div className="grid gap-4 lg:grid-cols-2">
      <section aria-labelledby="report-status-heading" className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
        <h4 id="report-status-heading" className="font-semibold">Trạng thái báo cáo</h4>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">Chọn một trạng thái để áp dụng nhanh vào bộ lọc và danh sách.</p>
        <div className="mt-4 space-y-2">
          {statusOrder.map(status => <Button variant="ghost" key={status} type="button" aria-label={`Lọc trạng thái ${getReportStatusLabel(status)}`} aria-pressed={selectedStatus === status}
            onClick={() => onSelectStatus(status)} className="group block h-auto w-full whitespace-normal text-foreground rounded-lg border border-transparent p-2.5 text-left transition-colors hover:border-border hover:bg-accent aria-pressed:font-semibold aria-pressed:border-primary aria-pressed:bg-primary/5">
            <span className="flex items-center justify-between gap-3 text-sm"><span>{getReportStatusLabel(status)}</span><span className="font-semibold tabular-nums">{number.format(analysis.statuses[status])}</span></span>
            <Progress aria-hidden="true" size="small" showInfo={false}
              percent={analysis.total ? analysis.statuses[status] / analysis.total * 100 : 0}
              strokeColor={status === "rejected" ? "var(--muted-foreground)" : status === "resolved" ? "var(--success)" : "var(--primary)"} />
          </Button>)}
        </div>
        {analysis.statuses.unknown > 0 ? <p className="mt-3 text-xs text-muted-foreground">Chưa rõ trạng thái: {number.format(analysis.statuses.unknown)} báo cáo (vẫn tính trong tổng).</p> : null}
      </section>
      <section aria-labelledby="report-trend-heading" className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
        <h4 id="report-trend-heading" className="font-semibold">Nhịp gửi báo cáo</h4>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">7 ngày có báo cáo gần nhất trong phạm vi đang xem · UTC+7</p>
        {days.length ? <ReportTrendChart days={days} /> : <p className="flex min-h-48 items-center justify-center text-sm text-muted-foreground">Chưa có ngày gửi hợp lệ để vẽ biểu đồ.</p>}
        <p className="mt-3 text-xs leading-5 text-muted-foreground">{number.format(analysis.undated)} báo cáo thiếu ngày hợp lệ vẫn có trong tổng. Các ngày không có báo cáo không được vẽ.</p>
      </section>
    </div>

    <div className="grid gap-4">
      <section aria-labelledby="report-location-heading" className="min-w-0 overflow-hidden rounded-xl border bg-card">
        <div className="border-b p-4 sm:p-5">
          <h4 id="report-location-heading" className="font-semibold">Địa điểm cần đối chiếu</h4>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Xếp theo tổng báo cáo, rồi số chưa hoàn tất. Mỗi địa điểm một dòng; các mã báo cáo khác nhau vẫn được giữ riêng.</p>
        </div>
        {analysis.locations.length ? <ul className="max-h-96 divide-y overflow-y-auto overscroll-contain p-2" aria-label="Các địa điểm không lặp">
          {priorityLocations.map(location => <li key={location.key}>
            <Button variant="ghost" type="button" aria-label={`Xem báo cáo tại ${location.label}`} aria-pressed={selectedLocation === location.key} onClick={() => onSelectLocation(location.key)}
              className="flex h-auto w-full items-start gap-3 whitespace-normal rounded-lg p-3 text-left text-foreground transition-colors hover:bg-accent aria-pressed:bg-primary/10">
              <MapPinIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1 space-y-1.5">
                <span className="block text-sm font-semibold [overflow-wrap:anywhere]">{location.label}</span>
                <span className="block text-xs leading-5 text-muted-foreground">{location.precision === "address" ? "Địa chỉ đầy đủ" : "Tọa độ GPS chính xác"} · {location.open} chưa hoàn tất</span>
              </span>
              <span className="shrink-0 rounded-lg border bg-background px-2.5 py-1 text-sm font-bold tabular-nums" aria-label={`${location.reports.length} báo cáo`}>{number.format(location.reports.length)}</span>
            </Button>
          </li>)}
        </ul> : <p className="p-5 text-sm text-muted-foreground">Chưa đủ địa chỉ hoặc GPS hợp lệ để xác định địa điểm.</p>}
        <p className="border-t bg-muted/30 p-4 text-xs leading-5 text-muted-foreground">{number.format(analysis.unknownLocationReports)} báo cáo chưa đủ vị trí được giữ riêng trong danh sách; không gom cả phường/xã thành một điểm.</p>
      </section>

    </div>

  </section>;
}