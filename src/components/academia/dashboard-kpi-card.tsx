"use client"

import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import {
  academiaDashboardLayout,
  academiaKpiIconSurface,
  type AcademiaKpiTone,
} from "@/lib/academia/dashboard-tokens"
import { InfoTip } from "@/components/ui/info-tip"
import { cn } from "@/lib/utils"

export type AcademiaDashboardKpiCardProps = {
  label: string
  value: React.ReactNode
  caption: string
  icon: LucideIcon
  tone: AcademiaKpiTone
  href?: string
  valueClassName?: string
  highlight?: boolean
  /** Explicação no ícone ao lado do rótulo */
  help?: React.ReactNode
  /** Linha extra (ex.: comparativo com mês anterior) */
  compare?: { text: string; className?: string }
}

export function AcademiaDashboardKpiCard({
  label,
  value,
  caption,
  icon: Icon,
  tone,
  href,
  valueClassName = "text-slate-900",
  highlight,
  help,
  compare,
}: AcademiaDashboardKpiCardProps) {
  const inner = (
    <Card
      className={cn(
        "h-full",
        help ? "overflow-visible" : "overflow-hidden",
        academiaDashboardLayout.card,
        href && "cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-lg",
        highlight && "ring-1 ring-primary/20"
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <p className={academiaDashboardLayout.sectionLabel}>{label}</p>
            {help ? <InfoTip content={help} className="-mt-0.5" /> : null}
          </div>
          <div
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-xl",
              academiaKpiIconSurface[tone]
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={2} />
          </div>
        </div>
        <p className={cn("mt-2 text-2xl font-bold tracking-tight md:text-3xl", valueClassName)}>{value}</p>
        <p className="mt-2 text-xs text-slate-500">{caption}</p>
        {compare?.text ? (
          <p className={cn("mt-1 text-xs font-medium", compare.className ?? "text-slate-500")}>{compare.text}</p>
        ) : null}
      </CardContent>
    </Card>
  )

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {inner}
      </Link>
    )
  }
  return inner
}