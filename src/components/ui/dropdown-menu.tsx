"use client"

import * as React from "react"
import { Dropdown } from "antd"
import { Slot } from "./slot"
import { Button } from "./button"
import { CheckIcon, ChevronRightIcon } from "@heroicons/react/24/solid"
import { cn } from "@/lib/utils"

type DivProps = React.ComponentProps<"div">
type MenuProps = {
  children?: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  modal?: boolean
  dir?: "ltr" | "rtl"
}
type TriggerProps = React.ComponentProps<"button"> & { asChild?: boolean; inset?: boolean }
type ContentProps = DivProps & {
  align?: "start" | "center" | "end"
  side?: "top" | "bottom" | "left" | "right"
  sideOffset?: number
  loop?: boolean
}
const MenuContext = React.createContext({ open: false, last: false, close: () => {} })

function DropdownMenu({ children, open, defaultOpen, onOpenChange, dir }: MenuProps) {
  const [local, setLocal] = React.useState(defaultOpen ?? false)
  const [last, setLast] = React.useState(false)
  const visible = open ?? local
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const parent = React.useContext(MenuContext)
  const parts = React.Children.toArray(children)
  const trigger = parts.find((part): part is React.ReactElement<TriggerProps> =>
    React.isValidElement(part) && (part.type === DropdownMenuTrigger || part.type === DropdownMenuSubTrigger))
  const content = parts.find((part): part is React.ReactElement<ContentProps> =>
    React.isValidElement(part) && (part.type === DropdownMenuContent || part.type === DropdownMenuSubContent || part.type === DropdownMenuPortal))
  const { align, side = "bottom", sideOffset = 4 } = content?.props ?? {}
  const sub = trigger?.type === DropdownMenuSubTrigger
  function change(next: boolean) {
    if (open === undefined) setLocal(next)
    if (!next) setLast(false)
    onOpenChange?.(next)
  }
  function close() {
    change(false)
    if (sub) parent.close()
    else triggerRef.current?.focus()
  }
  React.useImperativeHandle(trigger?.props.ref, () => triggerRef.current!, [])
  if (!trigger) return null
  return (
    <MenuContext.Provider value={{ open: visible, last, close }}>
      <Dropdown trigger={["click"]} open={visible} onOpenChange={change} destroyOnHidden
        disabled={trigger.props.disabled}
        placement={sub ? "rightTop" : side === "left" || side === "right" ? side :
          align === "center" ? side : `${side}${(align === "end") !== (dir === "rtl") ? "Right" : "Left"}`}
        align={{ offset: [0, side === "top" ? -sideOffset : sideOffset] }}
        popupRender={() => content ?? <div />}>
        {React.cloneElement(trigger, {
          ref: triggerRef,
          "aria-haspopup": "menu",
          "aria-expanded": visible,
          onKeyDown(event) {
            trigger.props.onKeyDown?.(event)
            if (event.defaultPrevented) return
            if (sub ? event.key === "ArrowRight" : ["ArrowDown", "ArrowUp"].includes(event.key)) {
              event.preventDefault()
              setLast(event.key === "ArrowUp")
              change(true)
            }
          },
        })}
      </Dropdown>
    </MenuContext.Provider>
  )
}

function DropdownMenuPortal({ children }: { children?: React.ReactNode; container?: Element | null }) {
  return <>{children}</>
}

function DropdownMenuTrigger({ asChild, ...props }: TriggerProps) {
  return asChild ? <Slot data-slot="dropdown-menu-trigger" {...props} /> :
    <Button type="button" data-slot="dropdown-menu-trigger" {...props} />
}

function menuItems(menu: HTMLElement) {
  return Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])'))
}

function DropdownMenuContent({ ref, className, onKeyDown, align, side, sideOffset, loop = true, ...props }: ContentProps) {
  const { open, last, close } = React.useContext(MenuContext)
  const menu = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => menu.current!, [])
  React.useEffect(() => {
    if (open && menu.current) menuItems(menu.current).at(last ? -1 : 0)?.focus()
  }, [open, last])
  return (
    <div {...props} ref={menu} role="menu" data-slot="dropdown-menu-content" data-align={align}
      data-side={side} data-side-offset={sideOffset}
      className={cn("max-h-[75vh] min-w-32 overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md", className)}
      onKeyDown={event => {
        onKeyDown?.(event)
        if (event.defaultPrevented) return
        const items = menuItems(event.currentTarget)
        const current = items.indexOf(event.target as HTMLElement)
        let next: number
        switch (event.key) {
          case "Escape": case "Tab":
            // Restore the trigger before Tab's default action advances focus.
            event.stopPropagation()
            if (event.key === "Escape") event.preventDefault()
            close()
            return
          case "Home": next = 0; break
          case "End": next = items.length - 1; break
          case "ArrowUp": next = current - 1; break
          case "ArrowDown": next = current + 1; break
          case "Enter": case " ":
            event.preventDefault()
            items[current]?.click()
            return
          default: return
        }
        event.preventDefault()
        items[loop ? (next + items.length) % items.length : next]?.focus()
      }} />
  )
}

function DropdownMenuGroup(props: DivProps) {
  return <div role="group" data-slot="dropdown-menu-group" {...props} />
}

type ItemProps = Omit<DivProps, "onSelect"> & {
  disabled?: boolean
  inset?: boolean
  asChild?: boolean
  variant?: "default" | "destructive"
  onSelect?: (event: Event) => void
}
function DropdownMenuItem({ asChild, disabled, inset, variant, className, onSelect, onClick, ...props }: ItemProps) {
  const { close } = React.useContext(MenuContext)
  const Item = asChild ? Slot : "div"
  return (
    <Item role="menuitem" tabIndex={-1} data-slot="dropdown-menu-item" {...props}
      aria-disabled={disabled} data-variant={variant}
      className={cn("flex min-h-10 cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-sm outline-none hover:bg-accent focus:bg-accent aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-4",
        inset && "pl-7", variant === "destructive" && "text-destructive", className)}
      onClick={event => {
        if (disabled) return
        onClick?.(event)
        if (event.defaultPrevented) return
        const select = new Event("select", { cancelable: true })
        onSelect?.(select)
        if (!select.defaultPrevented) close()
      }} />
  )
}

function DropdownMenuCheckboxItem({ checked, onCheckedChange, children, onSelect, ...props }: ItemProps & {
  checked?: boolean | "indeterminate"; onCheckedChange?: (value: boolean) => void
}) {
  return <DropdownMenuItem {...props} role="menuitemcheckbox" aria-checked={checked === "indeterminate" ? "mixed" : !!checked}
    onSelect={event => { onSelect?.(event); onCheckedChange?.(checked !== true) }}>
    {children}{checked && <CheckIcon className="ml-auto" />}
  </DropdownMenuItem>
}

type RadioProps = { value?: string; onValueChange?: (value: string) => void }
const Radio = React.createContext<RadioProps>({})
function DropdownMenuRadioGroup({ value, onValueChange, ...props }: DivProps & RadioProps) {
  return <Radio.Provider value={{ value, onValueChange }}><DropdownMenuGroup {...props} /></Radio.Provider>
}
function DropdownMenuRadioItem({ value, children, onSelect, ...props }: ItemProps & { value: string }) {
  const group = React.useContext(Radio)
  return <DropdownMenuItem {...props} role="menuitemradio" aria-checked={value === group.value}
    onSelect={event => { onSelect?.(event); group.onValueChange?.(value) }}>
    {children}{value === group.value && <CheckIcon className="ml-auto" />}
  </DropdownMenuItem>
}
function DropdownMenuLabel({ inset, className, ...props }: DivProps & { inset?: boolean }) {
  return <div className={cn("px-2 py-1 text-xs font-medium text-muted-foreground", inset && "pl-7", className)} {...props} />
}
function DropdownMenuSeparator({ className, ...props }: DivProps) {
  return <div role="separator" className={cn("my-1 h-px bg-border", className)} {...props} />
}
function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={cn("ml-auto text-xs text-muted-foreground", className)} {...props} />
}
function DropdownMenuSubTrigger({ children, inset, className, ...props }: TriggerProps) {
  return <DropdownMenuTrigger role="menuitem" tabIndex={-1} className={cn("flex w-full items-center gap-2 p-2", inset && "pl-7", className)} {...props}>
    {children}<ChevronRightIcon className="ml-auto size-4" />
  </DropdownMenuTrigger>
}
const DropdownMenuSub = DropdownMenu
const DropdownMenuSubContent = DropdownMenuContent

export {
  DropdownMenu, DropdownMenuPortal, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuGroup, DropdownMenuLabel, DropdownMenuItem, DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut,
  DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent,
}
