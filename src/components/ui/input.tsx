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
      className={cn(
        "h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-foreground text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }