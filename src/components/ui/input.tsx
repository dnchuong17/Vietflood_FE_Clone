"use client";

import { Input as AntInput } from "antd"
import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ style, ref, size, prefix, color, className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <AntInput
      ref={node => {
        const element = node?.input ?? null
        if (typeof ref === "function") return ref(element)
        if (ref) ref.current = element
      }}
      htmlSize={size}
      prefix={prefix}
      style={{ color, ...style }}
      type={type}
      data-slot="input"
      status={props["aria-invalid"] === true || props["aria-invalid"] === "true" ? "error" : undefined}
      className={cn("h-11 w-full min-w-0 text-base md:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", className)}
      {...props}
    />
  )
}

export { Input }