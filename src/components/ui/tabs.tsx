"use client"

import * as React from "react"
import { Button } from "./button"
import { Tabs as AntTabs } from "antd"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

type DivProps = React.ComponentProps<"div">
type TabProps = DivProps & {
  orientation?: "vertical" | "horizontal"
  activationMode?: "automatic" | "manual"
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
}
type ContentProps = DivProps & { value: string; forceMount?: boolean }
const TabContext = React.createContext({
  id: "", active: "", vertical: false, manual: false, rtl: false,
  select: (() => {}) as (value: string) => void,
})

function Tabs({ ref, id, value, defaultValue, onValueChange, className, children,
  orientation = "horizontal", activationMode, ...props }: TabProps) {
  const generated = React.useId()
  const base = id ?? generated
  const tabs = React.useRef<React.ComponentRef<typeof AntTabs>>(null)
  React.useImperativeHandle(ref, () => tabs.current!.nativeElement!, [])
  const parts = React.Children.toArray(children)
  const list = parts.find(part => React.isValidElement(part) && part.type === TabsList)
  const panels = parts.filter((part): part is React.ReactElement<ContentProps> =>
    React.isValidElement(part) && part.type === TabsContent)
  const triggers = React.Children.toArray(React.isValidElement<DivProps>(list) ? list.props.children : null)
    .filter((part): part is React.ReactElement<React.ComponentProps<typeof TabsTrigger>> =>
      React.isValidElement(part) && part.type === TabsTrigger)
  const vertical = orientation === "vertical"
  const [local, setLocal] = React.useState(defaultValue)
  const active = value ?? local ?? panels[0]?.props.value
  function select(next: string) {
    if (active === next) return
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  return (
    <TabContext.Provider value={{ id: base, active, vertical, manual: activationMode === "manual", rtl: props.dir === "rtl", select }}>
      <AntTabs
        {...props}
        ref={tabs}
        id={base}
        activeKey={active}
        onChange={select}
        data-slot="tabs"
        data-orientation={orientation}
        tabPlacement={vertical ? "start" : "top"}
        className={cn("group/tabs gap-2", className)}
        renderTabBar={vertical || activationMode === "manual" ? () => <>{list}</> : undefined}
        items={panels.map(panel => ({
          key: panel.props.value,
          label: triggers.find(tab => tab.props.value === panel.props.value)?.props.children ?? panel.props.value,
          disabled: triggers.find(tab => tab.props.value === panel.props.value)?.props.disabled,
          forceRender: panel.props.forceMount,
          destroyOnHidden: !panel.props.forceMount,
          children: panel,
        }))}
      />
    </TabContext.Provider>
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center justify-center max-w-full flex-wrap rounded-md p-1 text-muted-foreground group-data-horizontal/tabs:min-h-11 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "border-b border-border",
        line: "gap-1 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({ className, variant = "default", loop = true, onKeyDown, ...props }:
  DivProps & VariantProps<typeof tabsListVariants> & { loop?: boolean }) {
  const { vertical, rtl, manual } = React.useContext(TabContext)
  return (
    <div {...props} role="tablist" data-slot="tabs-list" data-variant={variant}
      aria-orientation={vertical ? "vertical" : "horizontal"}
      className={cn(tabsListVariants({ variant }), vertical && "flex-col", className)}
      onKeyDown={event => {
        onKeyDown?.(event)
        if (event.defaultPrevented) return
        const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'))
        const current = tabs.indexOf(event.target as HTMLButtonElement)
        if (current < 0) return
        const forward = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight"
        const back = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft"
        let next: number
        switch (event.key) {
          case "Home": next = 0; break
          case "End": next = tabs.length - 1; break
          case forward: next = current + 1; break
          case back: next = current - 1; break
          default: return
        }
        event.preventDefault()
        const tab = tabs[loop ? (next + tabs.length) % tabs.length : next]
        tab?.focus()
        if (!manual) tab?.click()
      }} />
  )
}

function TabsTrigger({ value, className, onClick, ...props }: React.ComponentProps<"button"> & { value: string }) {
  const tabs = React.useContext(TabContext)
  const selected = tabs.active === value
  return (
    <Button type="button" variant="ghost" {...props} role="tab" data-slot="tabs-trigger"
      id={`${tabs.id}-tab-${value}`} aria-controls={`${tabs.id}-panel-${value}`}
      aria-selected={selected} tabIndex={selected ? 0 : -1} data-state={selected ? "active" : "inactive"}
      className={cn("inline-flex min-h-9 flex-1 items-center justify-center gap-2 rounded-sm px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 [&_svg]:size-4",
        selected && "bg-card text-primary group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:underline", className)}
      onClick={event => {
        onClick?.(event)
        if (!event.defaultPrevented) tabs.select(value)
      }} />
  )
}

function TabsContent({ value, forceMount, className, ...props }: ContentProps) {
  const { active } = React.useContext(TabContext)
  return <div {...props} data-slot="tabs-content" data-force-mount={forceMount}
    data-state={active === value ? "active" : "inactive"} className={cn("min-w-0 flex-1 text-sm", className)} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }