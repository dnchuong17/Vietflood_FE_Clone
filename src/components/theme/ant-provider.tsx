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
  return (
    <ConfigProvider locale={viVN} theme={{
      algorithm: mounted && resolvedTheme === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: { fontFamily: "var(--font-body)", motion: !reduced },
    }}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
