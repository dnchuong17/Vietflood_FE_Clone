"use client";

import { App, ConfigProvider, theme } from "antd";
import viVN from "antd/locale/vi_VN";
import { useTheme } from "next-themes";
import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

export function AntProvider({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  const foreground = dark ? "#EDF3F8" : "#172B3A";
  const muted = dark ? "#AABAC8" : "#526477";
  const surface = dark ? "#172532" : "#FFFFFF";
  return (
    <ConfigProvider locale={viVN} theme={{
      algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: {
        fontFamily: "var(--font-body)", borderRadius: 12, controlHeight: 44,
        controlHeightSM: 40, controlHeightLG: 48, motion: false,
        colorPrimary: dark ? "#7DC7F4" : "#1266A8",
        colorLink: dark ? "#7DC7F4" : "#1266A8",
        colorLinkHover: dark ? "#A6DCFF" : "#0C5188",
        colorText: foreground, colorTextSecondary: muted, colorTextPlaceholder: muted,
        colorBgContainer: surface, colorBgElevated: surface,
        colorBorder: dark ? "#70879B" : "#7D8D9C",
        colorBorderSecondary: dark ? "#344858" : "#DCE3E9",
      },
      components: {
        Button: { primaryShadow: "none", defaultShadow: "none", dangerShadow: "none",
          primaryColor: dark ? "#102B40" : "#FFFFFF" },
        Card: { bodyPadding: 0 },
      },
    }}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
