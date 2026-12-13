"use client";

import { Descriptions } from "antd";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftIcon as ArrowLeft,
  AdjustmentsHorizontalIcon as Sliders,
  ClockIcon as CalendarClock,
  ExclamationTriangleIcon as AlertTriangle,
  MapPinIcon as MapPin,
  PhotoIcon as ImageIcon,
  UserIcon as UserRound,
} from "@heroicons/react/24/solid";

import { LoadingBar } from "@/components/feedback/loading-bar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { normalizeRole } from "@/features/auth/lib/roles";
import { useAuthIdentity } from "@/features/auth/lib/use-auth-identity";
import {
  getReportDetail,
  type FloodReport,
  type ReportStatus,
} from "@/features/reports/api/reports";
import { getReportStatusLabel } from "@/features/reports/lib/status";
import {
  buildReportAddress,
  formatReportDateTime,
  getReportCoordinates,
  getReportImageUrls,
  getReportReporter,
  getReportTitle,
  normalizeReportStatus,
} from "@/features/reports/lib/report-detail";
import { withReportDetailTimeout } from "@/features/reports/lib/report-detail-timeout";

function statusBadgeVariant(status: ReportStatus): BadgeProps["variant"] {
  switch (status) {
    case "resolved":
      return "success";
    case "verified":
      return "warning";
    case "rejected":
      return "critical";
    default:
      return "secondary";
  }
}

export function ReportDetailPanel({ reportId }: { reportId: number }) {
  const identity = useAuthIdentity();
  const role = normalizeRole(identity?.role) ?? "citizen";
  const [report, setReport] = useState<FloodReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function loadReport() {
      if (!Number.isFinite(reportId)) {
        setError("Mã báo cáo không hợp lệ.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const nextReport = await withReportDetailTimeout(
          getReportDetail(role, reportId),
        );
        if (isActive) {
          setReport(nextReport);
        }
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Không thể tải chi tiết báo cáo.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadReport();

    return () => {
      isActive = false;
    };
  }, [reportId, role]);

  const detail = useMemo(() => {
    if (!report) {
      return null;
    }

    return {
      address: buildReportAddress(report) || "-",
      coordinates: getReportCoordinates(report),
      images: getReportImageUrls(report),
      reporter: getReportReporter(report),
      status: normalizeReportStatus(report.status),
      title: getReportTitle(report),
    };
  }, [report]);

  if (isLoading) {
    return (
      <LoadingBar
        title="Đang tải chi tiết báo cáo..."
        description="Đang đồng bộ thông tin vận hành và minh chứng."
      />
    );
  }

  if (error || !report || !detail) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Không thể mở báo cáo</AlertTitle>
        <AlertDescription>{error ?? "Không tìm thấy báo cáo."}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="grid items-start gap-4 [overflow-wrap:anywhere] xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="workspace-title break-words">{detail.title}</CardTitle>
              <CardDescription>Báo cáo #{report.id ?? reportId}</CardDescription>
            </div>
            <Badge variant={statusBadgeVariant(detail.status)}>
              {getReportStatusLabel(detail.status)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="workspace-stack min-w-0">
          <p className="text-sm leading-6 text-muted-foreground">
            {report.description || "Chưa có mô tả."}
          </p>

          <Descriptions
            bordered
            size="small"
            layout="vertical"
            column={identity?.role === "citizen" ? 1 : { xs: 1, sm: 2 }}
            styles={{ content: { overflowWrap: "anywhere" } }}
            items={[
              {
                key: "location",
                label: (
                  <span className="flex items-center gap-2">
                    <MapPin className="size-4 text-primary" aria-hidden="true" />
                    Vị trí
                  </span>
                ),
                children: (
                  <div>
                    {detail.address}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {detail.coordinates
                        ? `${detail.coordinates.latitude}, ${detail.coordinates.longitude}`
                        : "Chưa có toạ độ hợp lệ"}
                    </p>
                  </div>
                ),
              },
              ...(identity?.role !== "citizen" ? [{
                key: "reporter",
                label: (
                  <span className="flex items-center gap-2">
                    <UserRound className="size-4 text-primary" aria-hidden="true" />
                    Người báo
                  </span>
                ),
                children: (
                  <div>
                    {detail.reporter.name}
                    <p className="mt-1 text-xs text-muted-foreground">{detail.reporter.contact}</p>
                  </div>
                ),
              }] : []),
            ]}
          />

          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ImageIcon className="size-4 text-primary" aria-hidden="true" />
              Minh chứng
            </div>
            {detail.images.length > 0 ? (
              <div className="mt-3 flex flex-col gap-2">
                {detail.images.map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-11 truncate rounded-md border bg-background px-3 py-3 text-sm text-primary hover:bg-accent"
                  >
                    {url}
                  </a>
                ))}
              </div>
            ) : (
              <div className="mt-2 grid place-items-center gap-2 rounded-md border border-dashed p-3 text-center text-sm text-muted-foreground">
                <ImageIcon className="size-8 text-primary" aria-hidden="true" />
                <span>Chưa có tệp minh chứng.</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="workspace-stack min-w-0">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sliders className="size-5 text-primary" aria-hidden="true" />
              <CardTitle>Thông tin vận hành</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <Descriptions
              column={1}
              layout="vertical"
              size="small"
              items={[
                {
                  key: "created",
                  label: "Thời gian tạo",
                  children: (
                    <span className="flex items-center gap-2">
                      <CalendarClock className="size-4 text-primary" aria-hidden="true" />
                      {formatReportDateTime(report.createdAt)}
                    </span>
                  ),
                },
                {
                  key: "severity",
                  label: "Mức độ",
                  children: (
                    <span className="flex items-center gap-2">
                      <AlertTriangle className="size-4 text-primary" aria-hidden="true" />
                      {report.severity ?? "-"}
                    </span>
                  ),
                },
              ]}
            />
          </CardContent>
        </Card>

        <Button asChild variant="outline">
          <Link href="/bao-cao">
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Quay lại danh sách
          </Link>
        </Button>
      </div>
    </div>
  );
}