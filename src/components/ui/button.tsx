"use client";

import { Button as AntButton } from "antd";
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva("[&_svg]:size-4 [&_svg]:shrink-0", {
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
  ({ className, variant, size, asChild, type, children, ...props }, ref) => {
    const appearance = variant === "ghost" ? "text" : variant === "outline" || variant === "secondary" ? "default" : "primary";
    const antSize = size === "lg" ? "large" : size === "sm" ? "small" : "medium";
    const classes = cn(buttonVariants({ variant, size, className }));
    if (asChild) {
      const link = React.Children.only(children) as React.ReactElement<Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "type" | "color">>;
      const { children: label, className: linkClass, ...anchor } = link.props;
      return <AntButton size={antSize} type={appearance} danger={variant === "destructive"}
        className={cn(classes, linkClass)} {...anchor}>{label}</AntButton>;
    }
    return <AntButton ref={ref} size={antSize} type={appearance} htmlType={type ?? "button"}
      danger={variant === "destructive"} className={classes} {...props}>{children}</AntButton>;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };