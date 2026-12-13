"use client";

import { Button as AntButton } from "antd";
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 max-w-full whitespace-normal rounded-md text-center leading-snug text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline:
          "border border-input bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
        ghost: "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      size: {
        default: "min-h-11 px-4 py-2",
        sm: "min-h-11 rounded-sm px-3 py-2",
        lg: "min-h-11 px-5 py-2.5",
        icon: "size-11",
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
    const classes = cn(buttonVariants({ variant, size, className }));
    if (asChild) {
      const link = React.Children.only(children) as React.ReactElement<Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "type" | "color">>;
      const { children: label, className: linkClass, ...anchor } = link.props;
      return <AntButton type={appearance} danger={variant === "destructive"}
        className={cn(classes, linkClass)} {...anchor}>{label}</AntButton>;
    }
    return <AntButton ref={ref} type={appearance} htmlType={type ?? "button"}
      danger={variant === "destructive"} className={classes} {...props}>{children}</AntButton>;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
