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
  /** Abre a lista por trás do número. Não use junto com href. */
  onOpen?: () => void
  actionLabel?: string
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
  onOpen,
  actionLabel = "Ver lista",
  valueClassName = "text-slate-900",
  highlight,
  help,
  compare,
}: AcademiaDashboardKpiCardProps) {
  const clickable = Boolean(href || onOpen)
  const inner = (
    <Card
      className={cn(
        "h-full",
        help ? "overflow-visible" : "overflow-hidden",
        academiaDashboardLayout.card,
        clickable && "cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-lg",
        highlight && "ring-1 ring-primary/20"
      )}
      onClick={onOpen}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <p className={academiaDashboardLayout.sectionLabel}>{label}</p>
            {help ? (
              <span
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => event.stopPropagation()}
              >
                <InfoTip content={help} className="-mt-0.5" />
              </span>
            ) : null}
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
        {onOpen ? (
          <button
            type="button"
            className="mt-2 text-xs font-medium text-primary underline-offset-2 hover:underline"
            onClick={(event) => {
              event.stopPropagation()
              onOpen()
            }}
          >
            {actionLabel}
          </button>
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