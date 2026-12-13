"use client"

import * as React from "react"
import { Tooltip as AntTooltip } from "antd"
import { Slot } from "./slot"
import { Button } from "./button"
import { cn } from "@/lib/utils"

type Options = { children?: React.ReactNode; delayDuration?: number; disableHoverableContent?: boolean }
const Delay = React.createContext(0)

export function TooltipProvider({ children, delayDuration = 0 }: Options & { skipDelayDuration?: number }) {
  return <Delay.Provider value={delayDuration}>{children}</Delay.Provider>
}

type ContentProps = React.ComponentProps<"div"> & {
  side?: "top" | "bottom" | "left" | "right"
  align?: "start" | "center" | "end"
  sideOffset?: number
}

export function Tooltip({ children, delayDuration, open, defaultOpen, onOpenChange, disableHoverableContent }:
  Options & { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void }) {
  const delay = React.useContext(Delay)
  const parts = React.Children.toArray(children)
  const trigger = parts.find((part): part is React.ReactElement => React.isValidElement(part) && part.type === TooltipTrigger)
  const content = parts.find((part): part is React.ReactElement<ContentProps> => React.isValidElement(part) && part.type === TooltipContent)
  const [local, setLocal] = React.useState(defaultOpen ?? false)
  const visible = open ?? local
  function change(next: boolean) {
    if (open === undefined) setLocal(next)
    onOpenChange?.(next)
  }
  React.useEffect(() => {
    if (!visible) return
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (open === undefined) setLocal(false)
        onOpenChange?.(false)
      }
    }
    document.addEventListener("keydown", dismiss)
    return () => document.removeEventListener("keydown", dismiss)
  }, [visible, open, onOpenChange])
  if (!trigger) return null
  const { side = "top", align = "center" } = content?.props ?? {}
  return (
    <AntTooltip title={content} trigger={["hover", "focus"]}
      placement={align === "center" ? side : side === "top" || side === "bottom"
        ? `${side}${align === "start" ? "Left" : "Right"}`
        : `${side}${align === "start" ? "Top" : "Bottom"}`}
      mouseEnterDelay={(delayDuration ?? delay) / 1000} open={visible} onOpenChange={change}
      styles={{ root: { pointerEvents: disableHoverableContent ? "none" : undefined } }}>
      {trigger}
    </AntTooltip>
  )
}

export function TooltipTrigger({ asChild, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  return asChild ? <Slot data-slot="tooltip-trigger" {...props} /> : <Button type="button" data-slot="tooltip-trigger" {...props} />
}

export function TooltipContent({ side, align, sideOffset, style, className, ...props }: ContentProps) {
  return <div data-slot="tooltip-content" data-side={side} data-align={align}
    className={cn("max-w-xs text-xs", className)} style={{ margin: sideOffset, ...style }} {...props} />
}
