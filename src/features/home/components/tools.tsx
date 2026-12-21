"use client";

import { Radio, theme } from "antd";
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
  const { token } = theme.useToken();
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
          className="flex flex-wrap gap-y-2"
        >
          {OVERLAYS.map(({ value, label, icon: Icon }) => (
            <Radio.Button key={value} value={value} style={{ height: "auto", minHeight: token.controlHeight }} className="inline-flex max-w-full items-center whitespace-normal">
              <span className="flex min-w-0 items-center gap-1.5 whitespace-normal [overflow-wrap:anywhere]">
                <Icon className="size-4 shrink-0" aria-hidden="true" />{label}
              </span>
            </Radio.Button>
          ))}
        </Radio.Group>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Label htmlFor="weather-statistics">Bảng số liệu thời tiết</Label>
        <Switch id="weather-statistics" checked={state.isWeatherStatsVisible} onCheckedChange={(payload) => dispatch({ type: "setWeatherStatsVisibility", payload })} />
      </div>
    </div>
  );
}