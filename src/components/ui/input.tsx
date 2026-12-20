"use client";

import { Input as AntInput } from "antd"
import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ style, ref, size, prefix, color, className, type, ...props }: React.ComponentProps<"input">) {
  // File selections must remain uncontrolled native device inputs.
  if (type === "file") return <input ref={ref} type="file" style={{ color, ...style }} className={className} data-slot="input" {...props} />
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
      className={cn("w-full min-w-0", className)}
      {...props}
    />
  )
}

export { Input }