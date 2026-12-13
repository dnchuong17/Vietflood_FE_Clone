"use client";

import { Button as AntButton } from "antd";
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "max-w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "vf-primary", secondary: "vf-secondary", outline: "vf-outline",
        ghost: "vf-ghost", destructive: "vf-danger",
      },
      size: {
        default: "min-h-11", sm: "min-h-11 px-3", lg: "min-h-12", icon: "size-11 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, type, children, ...props }, ref) => {
    const appearance = variant === "ghost" ? "text" : variant === "outline" || variant === "secondary" ? "default" : "primary";
    const antSize = size === "lg" ? "large" : "medium";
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