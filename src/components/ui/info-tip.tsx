"use client"

import type { ReactNode } from "react"
import { CircleHelp } from "lucide-react"
import { cn } from "@/lib/utils"

/** Ícone de ajuda com texto ao passar o mouse ou focar (sem dependência extra). */
export function InfoTip({
  content,
  className,
  side = "top",
}: {
  content: ReactNode
  className?: string
  side?: "top" | "bottom"
}) {
  return (
    <span className={cn("group/info relative inline-flex align-middle", className)}>
      <button
        type="button"
        className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Mais informações"
      >
        <CircleHelp className="h-4 w-4" strokeWidth={2} aria-hidden />
      </button>
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-50 w-64 rounded-lg border bg-popover px-3 py-2 text-left text-xs font-normal leading-snug text-popover-foreground shadow-md",
          "opacity-0 transition-opacity group-hover/info:opacity-100 group-focus-within/info:opacity-100",
          side === "top" && "bottom-full left-1/2 mb-2 -translate-x-1/2",
          side === "bottom" && "left-1/2 top-full mt-2 -translate-x-1/2"
        )}
      >
        {content}
      </span>
    </span>
  )
}