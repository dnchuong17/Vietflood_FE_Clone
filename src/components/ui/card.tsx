"use client";

import { Card as AntCard, Typography } from "antd";
import * as React from "react";
import { cn } from "@/lib/utils";

// Compatibility for existing composed cards: Ant owns the header/body and padding.
type CardProps = Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> & { title?: React.ReactNode };
const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, children, title, ...props }, ref) => {
    const parts = React.Children.toArray(children);
    const header = parts.find(part => React.isValidElement(part) && part.type === CardHeader);
    return <AntCard ref={ref} className={cn("min-w-0", className)}
      title={title ?? header} styles={{ title: { whiteSpace: "normal" } }} {...props}>{parts.filter(part => part !== header)}</AntCard>;
  },
);
Card.displayName = "Card";
const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("min-w-0 space-y-1 py-3", className)} {...props} />,
);
CardHeader.displayName = "CardHeader";
const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, children, ...props }, ref) => <Typography.Title ref={ref} level={5} style={{ margin: 0 }} className={className} {...props}>{children}</Typography.Title>,
);
CardTitle.displayName = "CardTitle";
const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => <Typography.Paragraph ref={ref} type="secondary" style={{ margin: 0, fontWeight: 400 }} className={className} {...props} />,
);
CardDescription.displayName = "CardDescription";
const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("min-w-0", className)} {...props} />,
);
CardContent.displayName = "CardContent";
export { Card, CardHeader, CardTitle, CardDescription, CardContent };