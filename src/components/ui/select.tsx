"use client"

import * as React from "react"
import { Select as AntSelect } from "antd"
import { ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/solid"
import { cn } from "@/lib/utils"

type SelectProps = {
  children?: React.ReactNode
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  name?: string
  form?: string
  autoComplete?: string
  required?: boolean
  disabled?: boolean
  dir?: "ltr" | "rtl"
}
type DivProps = React.ComponentProps<"div">
type ContentProps = DivProps & {
  position?: "item-aligned" | "popper"
  align?: "start" | "center" | "end"
  side?: "top" | "bottom" | "left" | "right"
  sideOffset?: number
}
type ItemProps = DivProps & { value: string; disabled?: boolean; textValue?: string }
type TriggerProps = Omit<React.ComponentPropsWithoutRef<"div">, "onChange" | "defaultValue" | "onSelect"> & {
  ref?: React.Ref<HTMLInputElement>
  disabled?: boolean
  size?: "sm" | "default"
}

// Parse synchronously so the selected label and form options are present during SSR.
type Option = { value: string; label: React.ReactNode; disabled?: boolean; "aria-label"?: string; item: React.ReactElement<ItemProps> }
type Group = { label: React.ReactNode; options: Option[] }
function collect(children: React.ReactNode): (Option | Group)[] {
  return React.Children.toArray(children).flatMap((child): (Option | Group)[] => {
    if (!React.isValidElement<DivProps>(child)) return []
    if (child.type === SelectItem) {
      const item = child as React.ReactElement<ItemProps>
      const { value, children: label, disabled, textValue } = item.props
      return [{ value, label, disabled, item, "aria-label": textValue }]
    }
    if (child.type === React.Fragment) return collect(child.props.children)
    if (child.type !== SelectGroup) return []
    const label = React.Children.toArray(child.props.children).find(part =>
      React.isValidElement(part) && part.type === SelectLabel)
    const options = collect(child.props.children).flatMap(part => "options" in part ? part.options : [part])
    return label ? [{ label, options }] : options
  })
}

export function Select({ children, ...props }: SelectProps) {
  const parts = React.Children.toArray(children)
  const content = parts.find((part): part is React.ReactElement<ContentProps> =>
    React.isValidElement(part) && part.type === SelectContent)
  return (
    <SelectContext.Provider value={{ ...props, content }}>
      {parts.filter(part => part !== content)}
    </SelectContext.Provider>
  )
}

const SelectContext = React.createContext<SelectProps & { content?: React.ReactElement<ContentProps> }>({})
const ValueContext = React.createContext<React.ReactNode>(null)

export function SelectValue({ children, placeholder, ...props }: Omit<React.ComponentProps<"span">, "placeholder"> & { placeholder?: React.ReactNode }) {
  const label = React.useContext(ValueContext)
  return <span data-slot="select-value" {...props}>{label == null ? placeholder : children ?? label}</span>
}

export function SelectTrigger({ ref, size = "default", children, className, ...trigger }: TriggerProps) {
  const { content, value, defaultValue, onValueChange, onOpenChange, disabled, required,
    name, form, autoComplete, dir, open, defaultOpen } = React.useContext(SelectContext)
  const [local, setLocal] = React.useState(defaultValue)
  const current = value ?? local
  const control = React.useRef<React.ComponentRef<typeof AntSelect>>(null)
  const native = React.useRef<HTMLSelectElement>(null)
  React.useImperativeHandle(ref, () => control.current!.nativeElement.querySelector("input")!, [])
  React.useEffect(() => {
    const owner = native.current?.form
    const reset = () => setLocal(defaultValue)
    owner?.addEventListener("reset", reset)
    return () => owner?.removeEventListener("reset", reset)
  }, [defaultValue, form])

  const options = collect(content?.props.children)
  const items = options.flatMap(part => "options" in part ? part.options : [part])
  const isDisabled = disabled || trigger.disabled
  const placement = content?.props.side === "top" ? "top" : "bottom"
  const align = content?.props.align === "end" ? "Right" : "Left"
  function change(next: string) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  return (
    <>
      <AntSelect<string>
        {...trigger}
        ref={control}
        data-slot="select-trigger"
        data-size={size}
        direction={dir}
        size={size === "sm" ? "medium" : "large"}
        className={cn("min-w-36 bg-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring", size === "sm" ? "min-h-10" : "min-h-11", className)}
        status={trigger["aria-invalid"] ? "error" : undefined}
        disabled={isDisabled}
        aria-required={required}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        onChange={change}
        value={current || null}
        virtual={false}
        placement={`${placement}${align}`}
        placeholder={children}
        labelRender={({ label, value }) => (
          <ValueContext.Provider value={label ?? value}>{children ?? label ?? value}</ValueContext.Provider>
        )}
        options={options}
        optionRender={({ data }) => data.item}
        popupRender={menu => content ? React.cloneElement(content, {}, menu) : menu}
      />
      <select ref={native} className="sr-only pointer-events-none" aria-hidden tabIndex={-1}
        form={form} name={name} autoComplete={autoComplete} required={required} disabled={isDisabled}
        value={current ?? ""} onChange={event => change(event.target.value)} onFocus={() => control.current?.focus()}>
        <option value="" />
        {items.map(({ item, value, label, disabled }) => <option key={value} value={value} disabled={disabled}>
          {item.props.textValue ?? (typeof label === "string" ? label : value)}
        </option>)}
      </select>
    </>
  )
}

export function SelectContent({ position, align, side, sideOffset, style, ...props }: ContentProps) {
  return <div data-slot="select-content" data-position={position} data-align={align} data-side={side}
    style={{ marginBlock: sideOffset, ...style }} {...props} />
}
export function SelectGroup(props: DivProps) {
  return <div role="group" data-slot="select-group" {...props} />
}
export function SelectLabel(props: DivProps) {
  return <div data-slot="select-label" {...props} />
}
export function SelectItem({ value, disabled, textValue, ...props }: ItemProps) {
  return <div data-slot="select-item" data-value={value} aria-disabled={disabled} aria-label={textValue} {...props} />
}
export function SelectSeparator(props: DivProps) {
  return <div role="separator" data-slot="select-separator" {...props} />
}
export function SelectScrollUpButton(props: DivProps) {
  return <div data-slot="select-scroll-up-button" {...props}><ChevronUpIcon className="size-4" /></div>
}
export function SelectScrollDownButton(props: DivProps) {
  return <div data-slot="select-scroll-down-button" {...props}><ChevronDownIcon className="size-4" /></div>
}
