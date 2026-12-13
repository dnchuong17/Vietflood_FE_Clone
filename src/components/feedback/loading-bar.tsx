"use client";

import { Spin } from "antd";
import { cn } from "@/lib/utils";

type LoadingBarProps = {
  title: string;
  description?: string;
  className?: string;
};

export function LoadingBar({ title, description, className }: LoadingBarProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "rounded-lg border border-border bg-card p-5 text-card-foreground shadow-sm",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <Spin aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">{title}</p>
          {description ? (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}