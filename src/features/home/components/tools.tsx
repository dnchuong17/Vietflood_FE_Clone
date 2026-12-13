"use client";

import { Radio } from "antd";
import { CloudIcon, SignalIcon, SunIcon, SparklesIcon, ArrowTrendingUpIcon, BeakerIcon } from "@heroicons/react/24/solid";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { type MapOverlay, useHomeDisplayState } from "../state/home-display-state";

const OVERLAYS = [
  { value: "rain", label: "Mưa", icon: BeakerIcon },
  { value: "wind", label: "Gió", icon: SignalIcon },
  { value: "temp", label: "Nhiệt độ", icon: SunIcon },
  { value: "rh", label: "Độ ẩm", icon: SparklesIcon },
  { value: "clouds", label: "Mây", icon: CloudIcon },
  { value: "pressure", label: "Áp suất", icon: ArrowTrendingUpIcon },
] as const satisfies ReadonlyArray<{ value: MapOverlay; label: string; icon: typeof CloudIcon }>;

export function Tools() {
  const { state, dispatch } = useHomeDisplayState();
  return (
    <div className="grid min-w-0 gap-3">
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-semibold">Lớp dữ liệu bản đồ</legend>
        <Radio.Group
          name="map-overlay"
          value={state.overlay}
          onChange={({ target }) => dispatch({ type: "setOverlay", payload: target.value })}
          buttonStyle="solid"
          className="grid! grid-cols-2 gap-2 min-[380px]:grid-cols-3 lg:grid-cols-2"
        >
          {OVERLAYS.map(({ value, label, icon: Icon }) => (
            <Radio.Button key={value} value={value} className="flex! min-h-11 min-w-0 items-center justify-center rounded-lg! border-s! px-1! before:hidden!">
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Icon className="size-4" aria-hidden="true" />{label}
              </span>
            </Radio.Button>
          ))}
        </Radio.Group>
      </fieldset>
      <div className="flex items-center justify-between min-h-11 gap-3 rounded-lg bg-muted px-3">
        <Label htmlFor="weather-statistics" className="text-xs">Bảng số liệu thời tiết</Label>
        <Switch id="weather-statistics" checked={state.isWeatherStatsVisible} onCheckedChange={(payload) => dispatch({ type: "setWeatherStatsVisibility", payload })} />
      </div>
    </div>
  );
}