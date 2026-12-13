"use client"

import * as React from "react"
import { Typography } from "antd"

import { cn } from "@/lib/utils"

function Label({
  children, className,
  ...props
}: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    ><Typography.Text className="text-inherit">{children}</Typography.Text></label>
  )
}

export { Label }