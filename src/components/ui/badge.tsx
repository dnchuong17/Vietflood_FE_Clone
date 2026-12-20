"use client";

import { Tag } from "antd";
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "",
  {
    variants: {
      variant: {
        default: "", secondary: "", outline: "",
        success: "", warning: "", critical: "",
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
  return <Tag color={colors[variant ?? "default"]} variant="outlined" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
