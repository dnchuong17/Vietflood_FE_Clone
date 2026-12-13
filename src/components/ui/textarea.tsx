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
      className={cn(
        "flex field-sizing-content min-h-24 w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-foreground text-base leading-6 transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }