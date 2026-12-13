"use client";

import { Alert as AntAlert } from "antd"
import * as React from "react"


import { cn } from "@/lib/utils"

function Alert({ className, variant, children, ...props }: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "default" | "destructive"
}) {
  const error = variant === "destructive"
  return <AntAlert data-slot="alert" role="alert" type={error ? "error" : "info"}
    className={cn("min-w-0 w-full", error && "text-destructive", className)}
    showIcon title={children} {...props} />
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "text-sm leading-6 text-pretty text-muted-foreground [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn("absolute top-2 right-2", className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }