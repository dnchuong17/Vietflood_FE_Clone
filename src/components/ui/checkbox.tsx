"use client"

import * as React from "react"
import { Checkbox as AntCheckbox } from "antd"
import { cn } from "@/lib/utils"

type Checked = boolean | "indeterminate"
type CheckboxProps = Omit<React.ComponentProps<"input">, "type" | "checked" | "defaultChecked" | "onChange" | "onClick"> & {
  checked?: Checked
  defaultChecked?: Checked
  onCheckedChange?: (checked: Checked) => void
  onClick?: React.MouseEventHandler<HTMLElement>
}

export function Checkbox({
  ref, checked, defaultChecked = false, onCheckedChange, className, ...props
}: CheckboxProps) {
  const control = React.useRef<React.ComponentRef<typeof AntCheckbox>>(null)
  React.useImperativeHandle(ref, () => control.current!.input!, [])
  const [local, setLocal] = React.useState(defaultChecked)
  const current = checked ?? local
  const mixed = current === "indeterminate"

  React.useEffect(() => {
    const form = control.current?.input?.form
    const reset = () => setLocal(defaultChecked)
    form?.addEventListener("reset", reset)
    return () => form?.removeEventListener("reset", reset)
  }, [defaultChecked, props.form])

  return (
    <AntCheckbox
      {...props}
      ref={control}
      data-slot="checkbox"
      data-state={mixed ? "indeterminate" : current ? "checked" : "unchecked"}
      aria-checked={mixed ? "mixed" : current}
      className={cn("peer shrink-0 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring", className)}
      checked={current === true}
      indeterminate={mixed}
      onChange={({ target }) => {
        if (checked === undefined) setLocal(target.checked)
        onCheckedChange?.(target.checked)
      }}
    />
  )
}
