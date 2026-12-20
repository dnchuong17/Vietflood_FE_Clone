"use client";

import { App, ConfigProvider, theme } from "antd";
import "dayjs/locale/vi";
import viVN from "antd/locale/vi_VN";
import { useTheme } from "next-themes";
import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};
const motionQuery = "(prefers-reduced-motion: reduce)";
function watchMotion(update: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function AntProvider({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const reduced = useSyncExternalStore(watchMotion, () => window.matchMedia(motionQuery).matches, () => true);
  const dark = mounted && resolvedTheme === "dark";
  const foreground = dark ? "#F8FAFC" : "#0F172A";
  const muted = dark ? "#CBD5E1" : "#334155";
  const surface = dark ? "#162238" : "#FFFFFF";
  return (
    <ConfigProvider locale={viVN} theme={{
      algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: {
        motion: !reduced, fontFamily: "var(--font-body)", fontSize: 16, borderRadius: 12, controlHeight: 44,
        controlHeightSM: 36, controlHeightLG: 56,
        colorBgLayout: dark ? "#0B1220" : "#F8FAFC",
        colorError: dark ? "#FF8585" : "#B42335",
        colorPrimary: dark ? "#93C5FD" : "#1D4ED8",
        colorLink: dark ? "#93C5FD" : "#1D4ED8",
        colorLinkHover: dark ? "#DBEAFE" : "#1E40AF",
        colorText: foreground, colorTextSecondary: muted, colorTextPlaceholder: muted,
        colorBgContainer: surface, colorBgElevated: surface,
        colorBorder: dark ? "#70879B" : "#64748B",
        colorBorderSecondary: dark ? "#363E4A" : "#E2E8F0",
      },
      components: {
        Button: { primaryColor: dark ? "#0F172A" : "#FFFFFF", fontWeight: 600, borderRadius: 16, borderRadiusLG: 16 },
        Menu: { itemHeight: 48, itemBorderRadius: 12, darkItemBg: "#10264C", darkItemColor: "#DDEFF9",
          darkItemSelectedBg: "#1D4ED8", darkItemSelectedColor: "#FFFFFF", darkItemHoverBg: "#1E407F", itemSelectedColor: dark ? "#91CAFF" : "#1D4ED8" },
        Card: { borderRadiusLG: 20 },
        Modal: { borderRadiusLG: 28 },
        Table: { fontSize: 14, headerBg: dark ? "#183446" : "#EFF6FF", rowHoverBg: dark ? "#153449" : "#F8FAFC", cellPaddingBlock: 14 },
        Layout: { siderBg: "#10264C" },
        Tag: { defaultColor: foreground },
      },
    }}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
