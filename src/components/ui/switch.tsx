"use client"

import * as React from "react"
import { Switch as AntSwitch } from "antd"
import { cn } from "@/lib/utils"

type SwitchProps = Omit<React.ComponentProps<"button">, "onChange" | "type" | "value" | "defaultValue"> & {
  size?: "sm" | "default"
  checked?: boolean
  required?: boolean
  value?: string
  onCheckedChange?: (checked: boolean) => void
}

export function Switch({
  ref, size = "default", checked, defaultChecked = false, onCheckedChange,
  onClick, className, name, value = "on", required, form, disabled, ...props
}: SwitchProps) {
  const button = React.useRef<HTMLButtonElement>(null)
  React.useImperativeHandle(ref, () => button.current!, [])
  const [local, setLocal] = React.useState(defaultChecked)
  const current = checked ?? local

  React.useEffect(() => {
    const owner = button.current?.form
    const reset = () => setLocal(defaultChecked)
    owner?.addEventListener("reset", reset)
    return () => owner?.removeEventListener("reset", reset)
  }, [defaultChecked, form])

  return (
    <>
      <AntSwitch
        {...{ ...props, form }}
        ref={button}
        disabled={disabled}
        aria-required={required}
        data-slot="switch"
        data-size={size}
        data-state={current ? "checked" : "unchecked"}
        className={cn("peer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", className)}
        size={size === "sm" ? "small" : "medium"}
        checked={current}
        onChange={(next) => {
          if (checked === undefined) setLocal(next)
          onCheckedChange?.(next)
        }}
        onClick={(_, event) => { if ("button" in event) onClick?.(event) }}
      />
      {/* Ant Switch is a button, so mirror the value for submission and validation. */}
      {(name || required) && (
        <input type="checkbox" className="sr-only pointer-events-none" tabIndex={-1} aria-hidden
          name={name} value={value} form={form} required={required} disabled={disabled}
          checked={current} onChange={() => {}} onFocus={() => button.current?.focus()} />
      )}
    </>
  )
}
