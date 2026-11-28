"use client"

import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

export type AcademiaDashboardHeaderProps = {
  title: string
  subtitleExtra?: string
  onRefresh: () => void
  isRefreshing: boolean
  actions?: ReactNode
}

export function AcademiaDashboardHeader({
  title,
  subtitleExtra,
  onRefresh,
  isRefreshing,
  actions,
}: AcademiaDashboardHeaderProps) {
  const subtitleDate = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })
  const subtitle = subtitleExtra ? `${subtitleDate} · ${subtitleExtra}` : subtitleDate

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">{title}</h1>
        <p className="mt-1 text-sm capitalize text-slate-500 md:text-base">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        <Button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="gap-2 rounded-xl bg-primary px-5 shadow-md hover:bg-primary/90"
        >
          <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
          Atualizar painel
        </Button>
      </div>
    </div>
  )
}