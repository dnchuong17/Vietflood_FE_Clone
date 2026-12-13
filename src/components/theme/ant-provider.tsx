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
  const foreground = dark ? "#EDF3F8" : "#172033";
  const muted = dark ? "#AABAC8" : "#526477";
  const surface = dark ? "#1B2028" : "#FFFFFF";
  return (
    <ConfigProvider locale={viVN} theme={{
      algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: {
        motion: !reduced, fontFamily: "var(--font-body)", borderRadius: 10, controlHeight: 44,
        controlHeightSM: 36, controlHeightLG: 48,
        colorBgLayout: dark ? "#101418" : "#F1F6FA",
        colorError: dark ? "#FF8585" : "#C5252D",
        colorPrimary: dark ? "#69B1FF" : "#0958D9",
        colorLink: dark ? "#69B1FF" : "#0958D9",
        colorLinkHover: dark ? "#A6DCFF" : "#0C5188",
        colorText: foreground, colorTextSecondary: muted, colorTextPlaceholder: muted,
        colorBgContainer: surface, colorBgElevated: surface,
        colorBorder: dark ? "#70879B" : "#7D8D9C",
        colorBorderSecondary: dark ? "#363E4A" : "#E1E5EB",
      },
      components: {
        Button: { primaryColor: dark ? "#102B40" : "#FFFFFF", fontWeight: 500 },
        Menu: { itemHeight: 46, itemBorderRadius: 8, darkItemBg: "#0B304F", darkItemColor: "#DDEFF9",
          darkItemSelectedBg: "#125675", darkItemSelectedColor: "#FFFFFF", darkItemHoverBg: "#174563", itemSelectedColor: dark ? "#91CAFF" : "#0958D9" },
        Table: { headerBg: dark ? "#183446" : "#EAF4F7", rowHoverBg: dark ? "#153449" : "#F1FAFA", cellPaddingBlock: 14 },
        Layout: { siderBg: "#0B304F" },
        Tag: { defaultColor: foreground },
      },
    }}>
      <App>{children}</App>
    </ConfigProvider>
  );
}