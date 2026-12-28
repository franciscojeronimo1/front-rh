import type { ReactNode } from "react"
import { InfoTip } from "@/components/ui/info-tip"

export function AcademiaPageHeader({
  title,
  subtitle,
  help,
  actions,
}: {
  title: string
  subtitle?: string
  /** Texto longo no ícone de ajuda ao lado do título */
  help?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl md:text-3xl">{title}</h1>
          {help ? <InfoTip content={help} side="bottom" /> : null}
        </div>
        {subtitle && <p className="mt-1 text-sm text-slate-500 md:text-base">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 [&_button]:rounded-xl [&_a]:rounded-xl">{actions}</div>
      )}
    </div>
  )
}
