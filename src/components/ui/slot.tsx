"use client";

import { Children, cloneElement, type HTMLAttributes, type ReactElement, type Ref } from "react";
import { cn } from "@/lib/utils";

type TriggerProps = HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> };

/** Forward Ant's event and ref bindings to a single interactive child. */
export function Slot({ children, className, style, ...props }: TriggerProps) {
  const child = Children.only(children) as ReactElement<TriggerProps>;
  const merged = { ...props, ...child.props, className: cn(className, child.props.className),
    style: { ...style, ...child.props.style } };
  for (const [key, handler] of Object.entries(props)) {
    const original = Reflect.get(child.props, key);
    if (/^on[A-Z]/.test(key) && typeof original === "function" && typeof handler === "function") {
      Reflect.set(merged, key, (event: React.SyntheticEvent) => {
        original(event);
        if (!event.defaultPrevented) handler(event);
      });
    }
  }
  return cloneElement(child, merged);
}