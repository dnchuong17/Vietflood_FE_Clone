"use client";

import { Tag } from "antd";
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 text-xs leading-5",
  {
    variants: {
      variant: {
        default: "vf-status-default", secondary: "vf-status-secondary", outline: "vf-status-outline",
        success: "vf-status-success", warning: "vf-status-warning", critical: "vf-status-critical",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  const colors = { default: "processing", success: "success", warning: "warning", critical: "error", outline: "default", secondary: "default" };
  return <Tag color={colors[variant ?? "default"]} variant={variant === "outline" ? "outlined" : "filled"} className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };