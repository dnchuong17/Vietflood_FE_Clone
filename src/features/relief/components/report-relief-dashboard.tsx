"use client";

import { DatePicker, Drawer, Grid, Pagination, Table, Tag, type TableColumnsType } from "antd";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowPathIcon, MapPinIcon } from "@heroicons/react/24/solid";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthIdentity } from "@/features/auth/lib/use-auth-identity";
import { canManageReports, normalizeRole } from "@/features/auth/lib/roles";
import { VietnamAddressPicker } from "@/features/location/components/vietnam-address-picker";
import { listReports, type FloodReport, type ReportStatus } from "@/features/reports/api/reports";
import { getReportStatusLabel, REPORT_STATUS_OPTIONS } from "@/features/reports/lib/status";
import { emptyReportFilters, filterUserReports, reportCreatedTime, reportDateRange, type ReportFilters } from "../lib/report-filters";
import { analyzeReports, deduplicateReports } from "../lib/report-analysis";
import { groupReportAreas } from "../lib/report-areas";
import { ReportAnalysisPanel } from "./report-analysis-panel";

const REPORTS_PER_PAGE = 12;

function statusLabel(report: FloodReport): string {
  const value = String(report.status ?? "pending").trim().toLowerCase();
  return REPORT_STATUS_OPTIONS.includes(value as ReportStatus)
    ? getReportStatusLabel(value as ReportStatus) : "Chưa rõ trạng thái";
}

function createdLabel(report: FloodReport): string {
  const time = reportCreatedTime(report);
  return time === null ? "Chưa có ngày gửi" : new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short",
  }).format(time);
}

function addressLabel(report: FloodReport) {
  return [report.addressLine ?? report.address_line, report.ward, report.province].filter(Boolean).join(", ") || "Chưa có địa chỉ";
}

function reporterLabel(report: FloodReport) {
  return report.user?.name || report.user?.username || report.userId || report.user_id || "Chưa có thông tin";
}

function ReportStatusBadge({ report }: { report: FloodReport }) {
  return <Badge variant={report.status === "resolved" ? "success" : "secondary"}>{statusLabel(report)}</Badge>;
}

function ReportDetailsLink({ report }: { report: FloodReport }) {
  if (!report.id) return null;
  return <Button asChild variant="outline" size="sm">
    <Link href={`/bao-cao/${report.id}`} aria-label={`Chi tiết báo cáo #${report.id}`}>Chi tiết</Link>
  </Button>;
}

function ReportResults({ reports }: { reports: FloodReport[] }) {
  const { lg } = Grid.useBreakpoint();
  const [preview, setPreview] = useState<FloodReport | null>(null);
  const selected = preview && reports.includes(preview) ? preview : null;
  const rows = reports.map((report, index) => ({ report, key: `${report.id ?? "missing"}-${index}` }));

  function actions(report: FloodReport) {
    return <div className="flex flex-wrap gap-2">
      <Button type="button" size="sm" aria-haspopup="dialog" aria-label={`Xem nhanh #${report.id ?? "—"}`}
        onClick={() => setPreview(report)}>Xem nhanh</Button>
      <ReportDetailsLink report={report} />
    </div>;
  }

  const columns: TableColumnsType<typeof rows[number]> = [
    { title: "Báo cáo", key: "report", render: (_, { report }) => <>
      <span className="text-xs font-semibold tabular-nums text-primary">#{report.id ?? "—"}</span>
      <h3 className="my-1 line-clamp-3 font-semibold">{report.description || "Chưa có mô tả"}</h3>
      <p className="text-xs text-muted-foreground">Người báo: {reporterLabel(report)}</p>
    </> },
    { title: "Địa chỉ", key: "address", width: "24%", render: (_, { report }) => addressLabel(report) },
    { title: "Trạng thái / Ngày gửi", key: "status", width: 164, render: (_, { report }) => <>
      <ReportStatusBadge report={report} />
      <p className="mt-1 text-xs tabular-nums text-muted-foreground">{createdLabel(report)}</p>
    </> },
    { title: "Thao tác", key: "actions", width: 220, render: (_, { report }) => actions(report) },
  ];

  return <>
    {lg ? <Table columns={columns} dataSource={rows} pagination={false} size="middle" tableLayout="fixed"
      className="min-w-0 overflow-hidden rounded-xl border [overflow-wrap:anywhere]"
      onRow={({ report }) => ({ "data-report-id": report.id, className: "align-top" })} />
      : <div className="grid min-w-0 gap-3">
        {rows.map(({ report, key }) => <article key={key} data-report-id={report.id}
          className="min-w-0 space-y-2 rounded-xl border bg-card p-4 text-card-foreground [overflow-wrap:anywhere] focus-within:border-primary">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold tabular-nums text-primary">#{report.id ?? "—"}</span>
            <ReportStatusBadge report={report} />
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{createdLabel(report)}</span>
          </div>
          <h3 className="line-clamp-3 text-base font-semibold">{report.description || "Chưa có mô tả"}</h3>
          <p className="flex items-start gap-2 text-sm text-muted-foreground"><MapPinIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{addressLabel(report)}</p>
          <p className="pb-1 text-xs text-muted-foreground">Người báo: {reporterLabel(report)}</p>
          {actions(report)}
        </article>)}
      </div>}
    <Drawer open={!!selected} title={`Báo cáo #${selected?.id ?? "—"}`} size="min(100vw, 460px)"
      destroyOnHidden focusable={{ trap: true, focusTriggerAfterClose: true }} onClose={() => setPreview(null)}
      closable={false} extra={<Button variant="ghost" onClick={() => setPreview(null)}>Đóng</Button>}
      footer={selected?.id ? <ReportDetailsLink report={selected} /> : null}>
      {selected && <div className="space-y-5 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-3"><ReportStatusBadge report={selected} />{createdLabel(selected)}</div>
        <p className="whitespace-pre-wrap text-base leading-7">{selected.description || "Chưa có mô tả"}</p>
        <dl className="space-y-4 border-t pt-4">
          <div><dt className="text-sm text-muted-foreground">Địa chỉ</dt><dd>{addressLabel(selected)}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Người báo</dt><dd>{reporterLabel(selected)}</dd></div>
        </dl>
      </div>}
    </Drawer>
  </>;
}

export function ReportReliefDashboard() {
  const identity = useAuthIdentity();
  const role = normalizeRole(identity?.role);
  const [loaded, setLoaded] = useState<{ role: string; reports: FloodReport[] } | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [draft, setDraft] = useState<ReportFilters>(emptyReportFilters);
  const [applied, setApplied] = useState<ReportFilters>(emptyReportFilters);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [locationKey, setLocationKey] = useState<string | null>(null);
  const [areaKey, setAreaKey] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const isAdmin = role === "admin";

  useEffect(() => {
    if (!role || !canManageReports(role)) return;
    let current = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const reports = await listReports(role!);
        if (current) {
          setLoaded({ role: role!, reports });
          setPage(1);
        }
      } catch (cause) {
        if (current) setError(cause instanceof Error ? cause.message : "Không thể tải báo cáo.");
      } finally {
        if (current) setLoading(false);
      }
    }
    void load();
    return () => { current = false; };
  }, [role, revision]);

  const rawReports = useMemo(() => loaded?.role === role ? loaded.reports : [], [loaded, role]);
  const deduplicated = useMemo(() => deduplicateReports(rawReports), [rawReports]);
  const reports = deduplicated.reports;
  const visible = useMemo(() => filterUserReports(reports, applied), [reports, applied]);
  const analysis = useMemo(() => analyzeReports(visible), [visible]);
  const areas = useMemo(() => groupReportAreas(visible), [visible]);
  const selectedArea = isAdmin ? [...areas.provinces, ...areas.wards].find(area => area.key === areaKey) : undefined;
  const areaReports = selectedArea ? new Set(selectedArea.reports) : null;
  const selectedLocation = isAdmin ? analysis.locations.find(location => location.key === locationKey) : undefined;
  const selectedReports = selectedLocation ? new Set(selectedLocation.reports) : null;
  const scoped = visible.filter(report => (!selectedReports || selectedReports.has(report)) &&
    (!areaReports || areaReports.has(report)));
  const pages = Math.max(1, Math.ceil(scoped.length / REPORTS_PER_PAGE));
  const currentPage = Math.min(page, pages);
  const paginated = scoped.slice((currentPage - 1) * REPORTS_PER_PAGE, currentPage * REPORTS_PER_PAGE);
  const isFiltered = Object.entries(applied).some(([key, value]) => key === "status" ? value !== "all" : Boolean(value));
  const hasData = loaded?.role === role;

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      reportDateRange(draft);
      setApplied({ ...draft });
      setLocationKey(null);
      setAreaKey(null);
      setPage(1);
      setFilterError(null);
    } catch (cause) {
      setFilterError(cause instanceof Error ? cause.message : "Bộ lọc không hợp lệ.");
    }
  }

  function reset(event?: React.SyntheticEvent) {
    // Controlled filters own reset; native reset would clear the mirrored status field.
    event?.preventDefault();
    setDraft(emptyReportFilters());
    setApplied(emptyReportFilters());
    setFilterError(null);
    setLocationKey(null);
    setAreaKey(null);
    setPage(1);
  }

  function quickStatus(status: ReportStatus) {
    const next = { ...applied, status };
    setApplied(next);
    setDraft(next);
    setFilterError(null);
    setLocationKey(null);
    setAreaKey(null);
    setPage(1);
  }

  function selectLocation(key: string) {
    setLocationKey(key);
    setAreaKey(null);
    setPage(1);
    requestAnimationFrame(() => document.getElementById("relief-report-results")?.focus());
  }

  return (
    <div className="workspace-stack report-workspace max-sm:gap-3" data-testid="report-relief-workspace">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base sm:text-xl font-semibold">Báo cáo người dân</h2>
        <div className="flex flex-wrap items-center gap-2">
          {hasData && <Button type="button" variant="outline" size="sm" onClick={() => {
            const heading = document.getElementById("relief-report-results");
            heading?.focus({ preventScroll: true });
            heading?.scrollIntoView({ block: "start" });
          }}><span className="max-sm:sr-only">Xem danh sách</span><span aria-hidden="true" className="sm:hidden">Xem</span> ({scoped.length})</Button>}
          <Button type="button" variant="ghost" size="sm" className="min-w-11" disabled={isLoading} onClick={() => setRevision(value => value + 1)}>
            <ArrowPathIcon className="size-4" aria-hidden="true" /><span className="max-sm:sr-only">Làm mới</span>
          </Button>
        </div>
      </header>

      <form aria-label="Bộ lọc báo cáo" onSubmit={apply} onReset={reset} className="workspace-toolbar grid items-end gap-3 max-sm:gap-y-2 max-sm:p-3 min-[360px]:grid-cols-2 lg:grid-cols-4 [&_input]:min-h-11 [&_button]:min-h-11 [&_button]:min-w-11 [&_input[role=combobox]]:pr-11 [&_input[role=combobox]:placeholder-shown]:px-2">
        <VietnamAddressPicker idPrefix="relief-filter" value={{ province: draft.province, ward: draft.ward }}
          onChange={address => setDraft(value => ({ ...value, ...address }))} className="min-[360px]:col-span-2 min-[360px]:grid-cols-2 max-sm:gap-2" />
        {(["from", "to"] as const).map(field => <div key={field} className="grid min-w-0 self-start gap-1.5">
          <label className="text-sm font-semibold" htmlFor={`relief-filter-${field}`}>{field === "from" ? "Từ ngày" : "Đến ngày"}</label>
          <DatePicker id={`relief-filter-${field}`} name={field} className="min-w-0 w-full max-sm:px-2" placeholder="DD/MM/YYYY"
            format="DD/MM/YYYY" previewValue={false}
            onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }}
            value={draft[field] ? dayjs(draft[field]) : null}
            onChange={date => setDraft(value => ({ ...value, [field]: date?.format("YYYY-MM-DD") ?? "" }))} />
        </div>)}
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold min-[360px]:col-span-2" htmlFor="relief-filter-search">Tìm báo cáo
          <Input id="relief-filter-search" name="query" value={draft.query} placeholder="Nội dung, địa chỉ hoặc người báo"
            onChange={event => setDraft(value => ({ ...value, query: event.target.value }))} />
        </label>
        <div className="grid min-w-0 gap-1.5 max-lg:col-span-full">
          <label htmlFor="relief-filter-status" className="text-sm font-semibold">Trạng thái báo cáo</label>
          <Select name="status" value={draft.status} onValueChange={status => setDraft(value => ({ ...value, status: status as ReportFilters["status"] }))}>
            <SelectTrigger id="relief-filter-status" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              {REPORT_STATUS_OPTIONS.map(status => <SelectItem key={status} value={status}>{getReportStatusLabel(status)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-2 min-[360px]:col-span-2 lg:justify-end lg:col-span-1 lg:max-xl:gap-1">
          <Button type="submit" className="lg:max-xl:px-2" aria-label="Áp dụng bộ lọc">Áp dụng</Button>
          <Button type="reset" variant="ghost" className="lg:max-xl:px-2" aria-label="Xóa bộ lọc">Xóa lọc</Button>
        </div>
      </form>
      {isFiltered && (
        <div aria-label="Bộ lọc đang áp dụng" role="group" className="atlas-filter-tags flex min-w-0 flex-wrap items-center gap-2 text-sm">
          <strong className="text-[var(--atlas-teal)]">Đang áp dụng</strong>
          {applied.province && <Tag>{applied.province}</Tag>}
          {applied.ward && <Tag>{applied.ward}</Tag>}
          {applied.from && <Tag>Từ {dayjs(applied.from).format("DD/MM/YYYY")}</Tag>}
          {applied.to && <Tag>Đến {dayjs(applied.to).format("DD/MM/YYYY")}</Tag>}
          {applied.status !== "all" && <Tag>{getReportStatusLabel(applied.status)}</Tag>}
          {applied.query && <Tag>Tìm: {applied.query}</Tag>}
        </div>
      )}
      {filterError ? <p role="alert" className="text-sm text-destructive">{filterError}</p> : null}

      {error ? <Alert variant="destructive"><AlertDescription className="space-y-3">
        <p>Không thể tải báo cáo. {error}</p>
        {hasData ? <p>Dữ liệu hiển thị là từ lần tải trước, chưa xác nhận cập nhật mới nhất.</p> : null}
        <Button type="button" variant="outline" disabled={isLoading} onClick={() => setRevision(value => value + 1)}>Thử lại</Button>
      </AlertDescription></Alert> : null}
      {isLoading ? <div role="status" className="space-y-3"><p className="text-sm">Đang tải báo cáo…</p><Skeleton className="h-28" /><Skeleton className="h-28" /></div> : null}
      {hasData && deduplicated.duplicateRows > 0 ? <Alert data-testid="report-dedup-notice"><AlertDescription>
        Đã loại {deduplicated.duplicateRows} dòng lặp mã khỏi phép đếm và danh sách. Mỗi mã chỉ xuất hiện một lần; không xóa báo cáo gốc.
        {deduplicated.conflictingIds > 0 ? ` Có ${deduplicated.conflictingIds} mã có dữ liệu không nhất quán; đang giữ bản đầu tiên API trả về, chưa xác nhận bản mới nhất. Hãy làm mới và đối chiếu chi tiết.` : ""}
      </AlertDescription></Alert> : null}
      {hasData && isAdmin ? <div aria-busy={isLoading}><ReportAnalysisPanel analysis={analysis} areas={areas} selectedArea={selectedArea?.key ?? null}
        onSelectArea={key => { setAreaKey(key); setLocationKey(null); setPage(1); if (key) requestAnimationFrame(() => document.getElementById("relief-report-results")?.focus()); }}
        totalLoaded={reports.length} isFiltered={isFiltered}
        selectedLocation={selectedLocation?.key ?? null} selectedStatus={applied.status}

        onSelectLocation={selectLocation} onSelectStatus={quickStatus} /></div> : null}
      {hasData ? <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <div><h3 id="relief-report-results" tabIndex={-1} className="scroll-mt-20 text-lg font-semibold">Danh sách báo cáo gốc</h3>
          <p role="status" className="mt-1 text-sm font-medium tabular-nums text-primary">{scoped.length} / {reports.length} báo cáo</p></div>
        {scoped.length > REPORTS_PER_PAGE ? <p className="text-xs text-muted-foreground">Trang {currentPage}/{pages} · {REPORTS_PER_PAGE} báo cáo mỗi trang</p> : null}
      </div> : null}
      {selectedArea ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
        <p className="min-w-0 text-sm [overflow-wrap:anywhere]">Đang xem khu vực: <strong>{selectedArea.label}</strong>. Biểu đồ vẫn theo toàn bộ bộ lọc đã áp dụng.</p>
        <Button type="button" variant="outline" onClick={() => { setAreaKey(null); setPage(1); }}>Bỏ chọn khu vực</Button>
      </div> : null}
      {selectedLocation ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
        <p className="min-w-0 text-sm [overflow-wrap:anywhere]">Đang xem địa điểm: <strong>{selectedLocation.label}</strong></p>
        <Button type="button" variant="outline" onClick={() => { setLocationKey(null); setPage(1); }}>Bỏ chọn địa điểm</Button>
      </div> : null}
      {!isLoading && hasData && visible.length > 0 && scoped.length === 0 ? <Card><CardContent className="space-y-3 p-6 text-sm">
        <p>Không có báo cáo trong phạm vi khu vực hoặc địa điểm đang chọn.</p>
        <Button type="button" variant="outline" onClick={() => { setLocationKey(null); setAreaKey(null); setPage(1); }}>Bỏ chọn phạm vi nhanh</Button>
      </CardContent></Card> : null}
      {!isLoading && !error && hasData && reports.length === 0 ? <Card><CardContent className="p-6 text-sm">Chưa có báo cáo người dân.</CardContent></Card> : null}
      {!isLoading && !error && reports.length > 0 && visible.length === 0 ? <Card><CardContent className="space-y-3 p-6 text-sm"><p>Không có báo cáo phù hợp với bộ lọc.</p><Button type="button" variant="outline" onClick={reset}>Xóa bộ lọc</Button></CardContent></Card> : null}
      {paginated.length > 0 && <ReportResults reports={paginated} />}
      {hasData && pages > 1 ? <nav aria-label="Phân trang báo cáo" className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p role="status" className="text-sm text-muted-foreground">Hiển thị {(currentPage - 1) * REPORTS_PER_PAGE + 1}–{Math.min(currentPage * REPORTS_PER_PAGE, scoped.length)} / {scoped.length}</p>
        <Pagination current={currentPage} pageSize={REPORTS_PER_PAGE} total={scoped.length} onChange={setPage}
          showSizeChanger={false} showLessItems locale={{ prev_page: "Trang báo cáo trước", next_page: "Trang báo cáo sau" }}
          styles={{ item: { minWidth: 44, minHeight: 44 } }} />
      </nav> : null}
    </div>
  );
}