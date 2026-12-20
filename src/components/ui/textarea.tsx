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
      className={cn("w-full min-w-0", className)}
      {...props}
    />
  )
}

export { Textarea }
