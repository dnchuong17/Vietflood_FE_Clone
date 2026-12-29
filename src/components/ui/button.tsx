"use client";

import { Button as AntButton, theme } from "antd";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva("h-auto py-[var(--vf-button-padding)] max-w-full whitespace-normal [overflow-wrap:anywhere] [&_svg]:size-4 [&_svg]:shrink-0", {
  variants: {
    variant: { default: "", secondary: "", outline: "", ghost: "", destructive: "" },
    size: { default: "", sm: "", lg: "", icon: "" },
  },
  defaultVariants: { variant: "default", size: "default" },
});

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, type, children, style, ...props }, ref) => {
    const { token } = theme.useToken();
    // Read the router directly: it is null outside the app (tests), where useRouter throws.
    const router = React.useContext(AppRouterContext);
    const minHeight = size === "sm" ? token.controlHeightSM : size === "lg" ? token.controlHeightLG : token.controlHeight;
    const fontSize = size === "lg" ? token.fontSizeLG : token.fontSize;
    const lineHeight = size === "lg" ? token.lineHeightLG : token.lineHeight;
    const paddingBlock = Math.max(0, (minHeight - Math.round(fontSize * lineHeight) - 2 * token.lineWidth) / 2);
    const flowStyle = { minHeight, '--vf-button-padding': `${paddingBlock}px`, ...style } as React.CSSProperties;
    const appearance = variant === "ghost" ? "text" : variant === "outline" || variant === "secondary" ? "default" : "primary";
    const antSize = size === "lg" ? "large" : size === "sm" ? "small" : "medium";
    const classes = cn(buttonVariants({ variant, size, className }));
    if (asChild) {
      const link = React.Children.only(children) as React.ReactElement<Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "type" | "color">>;
      const { children: label, className: linkClass, ...anchor } = link.props;
      // AntButton renders a plain anchor, so keep in-app navigation client side. A full
      // page load would tear down app-wide state such as a live location session.
      const navigate: React.MouseEventHandler<HTMLElement> = (event) => {
        anchor.onClick?.(event as React.MouseEvent<HTMLAnchorElement>);
        const { href, target } = anchor;
        if (!router || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
          || event.shiftKey || event.altKey || (target && target !== "_self")
          || !href?.startsWith("/") || href.startsWith("//")) return;
        event.preventDefault();
        router.push(href);
      };
      return <AntButton size={antSize} type={appearance} danger={variant === "destructive"}
        className={cn(classes, linkClass)} {...anchor} onClick={navigate} style={{ ...flowStyle, ...anchor.style }}>{label}</AntButton>;
    }
    return <AntButton ref={ref} size={antSize} type={appearance} htmlType={type ?? "button"}
      danger={variant === "destructive"} className={classes} {...props} style={flowStyle}>{children}</AntButton>;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };