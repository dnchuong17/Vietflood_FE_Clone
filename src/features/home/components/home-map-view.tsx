"use client";

import Link from "next/link";
import { MapPinIcon, ArrowTopRightOnSquareIcon, DocumentPlusIcon, RadioIcon } from "@heroicons/react/24/solid";
import { Button } from "@/components/ui/button";
import { useAuthIdentity } from "@/features/auth/lib/use-auth-identity";
import { normalizeRole } from "@/features/auth/lib/roles";
import { WindyMap } from "../../map/components/windy-map";
import { HomeDisplayProvider, useHomeDisplayState } from "../state/home-display-state";
import { Tools } from "./tools";

function HomeMapContent() {
  const { state } = useHomeDisplayState();
  const identity = useAuthIdentity();
  const isCitizen = normalizeRole(identity?.role) === "citizen";

  return (
    <div
      data-testid="map-workspace"
      className="grid min-w-0 overflow-hidden rounded-xl border border-border bg-card lg:h-[calc(100dvh-var(--navbar-height)-7.5rem)] lg:min-h-[32rem] lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[minmax(0,1fr)]"
    >
      <div className="relative h-[clamp(16rem,43dvh,30rem)] min-w-0 bg-[#071726] lg:h-full">
        <WindyMap mapOnlyMode={!state.isWeatherStatsVisible} overlay={state.overlay} />
      </div>
      <aside
        className="flex min-w-0 flex-col gap-4 border-t border-border p-3 sm:p-4 lg:overflow-y-auto lg:border-t-0 lg:border-l"
        aria-label="Điều khiển bản đồ"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Bản đồ hiện trường</h2>
          <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
            <MapPinIcon className="size-4" aria-hidden="true" /> Góc nhìn ban đầu: Đà Nẵng
          </span>
        </div>
        <div className="grid gap-2 min-[390px]:grid-cols-2 lg:grid-cols-1">
          <Button asChild>
            <Link href={isCitizen ? "/bao-cao" : "/cuu-tro"}>
              <DocumentPlusIcon aria-hidden="true" />{isCitizen ? "Báo cáo sự cố" : "Mở hàng chờ cứu trợ"}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/theo-doi"><RadioIcon aria-hidden="true" />Chia sẻ vị trí</Link>
          </Button>
        </div>
        <Tools />
        <div className="border-t border-border pt-3 lg:mt-auto">
          <p className="text-xs leading-5 text-muted-foreground">Dữ liệu thời tiết do Windy cung cấp, không phải bản đồ xác nhận vùng ngập. Kiểm tra thông báo chính thức và điều kiện thực tế.</p>
          <a href="https://www.windy.com/?16.047,108.206,6" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-primary">
            Mở Windy trong tab mới<ArrowTopRightOnSquareIcon className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </aside>
    </div>
  );
}

export function HomeMapView() {
  return <HomeDisplayProvider><HomeMapContent /></HomeDisplayProvider>;
}