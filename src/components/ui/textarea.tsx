"use client";

import { Input as AntInput } from "antd"
import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ style, ref, color, className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <AntInput.TextArea
      ref={node => {
        const element = node?.resizableTextArea?.textArea ?? null
        if (typeof ref === "function") return ref(element)
        if (ref) ref.current = element
      }}
      style={{ color, ...style }}
      data-slot="textarea"
      status={props["aria-invalid"] === true || props["aria-invalid"] === "true" ? "error" : undefined}
      className={cn("min-h-24 w-full min-w-0 text-base md:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", className)}
      {...props}
    />
  )
}

export { Textarea }