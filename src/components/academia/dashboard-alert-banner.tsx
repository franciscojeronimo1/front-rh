"use client"

import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { academiaAlertAccent } from "@/lib/academia/dashboard-tokens"

type Accent = keyof typeof academiaAlertAccent

export function AcademiaDashboardAlertBanner({
  href,
  icon: Icon,
  accent,
  children,
}: {
  href: string
  icon: LucideIcon
  accent: Accent
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 border-l-4 p-4 text-sm text-slate-800 shadow-sm transition-shadow hover:bg-slate-50/80 hover:shadow-md",
        academiaAlertAccent[accent]
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          accent === "info" && "bg-blue-500/10 text-blue-600",
          accent === "warning" && "bg-amber-500/10 text-amber-600",
          accent === "danger" && "bg-red-500/10 text-red-600"
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={2} />
      </span>
      <span className="leading-snug text-slate-700">{children}</span>
    </Link>
  )
}