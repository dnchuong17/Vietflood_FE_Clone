"use client";

import { Skeleton as AntSkeleton } from "antd"
import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("motion-safe:animate-pulse rounded-sm bg-muted", className)}
      {...props}
    ><AntSkeleton.Input block style={{ height: "100%", minHeight: 0 }} /></div>
  )
}

export { Skeleton }