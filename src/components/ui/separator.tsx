"use client";

import { Divider } from "antd";

export function Separator({ orientation = "horizontal", decorative = true, ...props }:
  React.HTMLAttributes<HTMLDivElement> & { orientation?: "horizontal" | "vertical"; decorative?: boolean }) {
  return <Divider data-slot="separator" orientation={orientation} aria-hidden={decorative} {...props} />;
}
