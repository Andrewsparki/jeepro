import * as React from "react"
import { cn } from "@/lib/utils"
import { GlassCard, HoverTint } from "./glass-card"

export interface CardProps extends React.ComponentProps<"div"> {
  hoverTint?: HoverTint;
  interactive?: boolean;
}

function Card({ className, hoverTint, interactive = false, ...props }: CardProps) {
  // We use our premium GlassCard for the base Card
  return (
    <GlassCard
      data-slot="card"
      interactive={interactive}
      hoverTint={hoverTint}
      className={cn(
        "flex flex-col gap-4 py-[var(--app-panel-padding)] text-card-foreground", // Standardized elevated surface
        className
      )}
      // We pass down props, but cast to any because GlassCard uses HTMLMotionProps
      {...(props as React.ComponentProps<typeof GlassCard>)}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-[var(--app-panel-padding)] has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("app-section-title", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("app-copy", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-[var(--app-panel-padding)]", className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex items-center px-[var(--app-panel-padding)] [.border-t]:pt-6", className)}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
