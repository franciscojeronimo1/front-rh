"use client"

import { useState } from "react"
import Link from "next/link"
import { CheckCircle2, ChevronRight, MessageCircle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import type { GymDashboardFinance } from "@/lib/api"
import { formatDateBR, formatMoney, whatsappLink } from "@/lib/academia/format"
import { maskFinanceDisplay } from "@/hooks/useHideFinanceValues"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import { cn } from "@/lib/utils"

/** Lista curta de inadimplentes (mensalidades vencidas e não pagas), com link para a ficha do aluno. */
export function DebtorsCard({
  finance,
  hideValues = false,
  title = "Inadimplentes",
  note,
}: {
  finance: GymDashboardFinance
  hideValues?: boolean
  title?: string
  note?: string
}) {
  const { debtors, debtorsCount, overdueAmount } = finance
  return (
    <Card className={academiaDashboardLayout.card} data-testid="debtors-card">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
        <div>
          <CardTitle className={academiaDashboardLayout.panelTitle}>{title}</CardTitle>
          <CardDescription className="text-slate-500">
            {debtorsCount === 0
              ? "Mensalidades vencidas e não pagas"
              : `${debtorsCount} aluno${debtorsCount === 1 ? "" : "s"} devendo ${maskFinanceDisplay(formatMoney(overdueAmount), hideValues)}`}
          </CardDescription>
          {note ? <p className="mt-1 text-xs text-slate-500">{note}</p> : null}
        </div>
      </CardHeader>
      <CardContent>
        {debtors.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10">
              <CheckCircle2 className="h-6 w-6 text-emerald-600" strokeWidth={2} />
            </div>
            <p className="font-semibold text-slate-900">Ninguém em atraso</p>
            <p className="text-sm text-slate-500">Todas as mensalidades vencidas foram pagas.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {debtors.map((d) => {
              const wa = whatsappLink(d.phone, d.name)
              return (
                <li key={d.memberId} className="flex items-center gap-3 py-3">
                  <Link href={`/academia/alunos/${d.memberId}`} className="group flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-sm font-semibold text-red-800">
                      {d.name.trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium group-hover:underline">{d.name}</p>
                      <p className="text-xs text-red-700">
                        {d.daysLate} dia{d.daysLate === 1 ? "" : "s"} de atraso · venceu {formatDateBR(d.oldestDueDate)}
                        {d.payments > 1 ? ` · ${d.payments} mensalidades` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-slate-900">
                      {maskFinanceDisplay(formatMoney(d.amount), hideValues)}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                  {wa && (
                    <Button
                      asChild
                      size="icon"
                      variant="outline"
                      className="shrink-0 rounded-lg border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="Chamar no WhatsApp"
                    >
                      <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`Chamar ${d.name} no WhatsApp`}>
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {debtorsCount > debtors.length && (
          <p className="pt-3 text-center text-xs text-muted-foreground">
            Mostrando os {debtors.length} com mais atraso de {debtorsCount}.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

type ChartMode = "revenue" | "members"

/** Gráfico de barras simples (sem biblioteca): receita ou entrada/saída de alunos nos últimos meses. */
export function MonthlyChartCard({
  finance,
  hideValues = false,
  note,
}: {
  finance: GymDashboardFinance
  hideValues?: boolean
  note?: string
}) {
  const [mode, setMode] = useState<ChartMode>("revenue")
  const points = finance.monthly
  const maxRevenue = Math.max(1, ...points.map((p) => p.revenue))
  const maxMembers = Math.max(1, ...points.map((p) => Math.max(p.newMembers, p.deactivated)))
  const BAR_AREA = 140

  return (
    <Card className={academiaDashboardLayout.card} data-testid="monthly-chart">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
        <div>
          <CardTitle className={academiaDashboardLayout.panelTitle}>Últimos {points.length} meses</CardTitle>
          <CardDescription className="text-slate-500">
            {mode === "revenue" ? "Mensalidades pagas por mês" : "Alunos novos e desativados por mês"}
          </CardDescription>
          {note ? <p className="mt-1 text-xs text-slate-500">{note}</p> : null}
        </div>
        <div className="flex shrink-0 rounded-xl border border-slate-200 bg-slate-50/80 p-1 text-xs">
          {(
            [
              ["revenue", "Entrou"],
              ["members", "Alunos"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={cn(
                "rounded-lg px-3 py-1.5 font-medium transition-colors",
                mode === value
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-2 sm:gap-4" style={{ height: BAR_AREA + 44 }}>
          {points.map((p) => (
            <div key={p.month} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              {mode === "revenue" ? (
                <>
                  <span className="truncate text-[11px] font-medium text-slate-600">
                    {p.revenue > 0
                      ? hideValues
                        ? "••••"
                        : formatMoney(p.revenue).replace(/,\d{2}$/, "")
                      : "—"}
                  </span>
                  <div
                    className="w-full max-w-12 rounded-t-md bg-emerald-500"
                    style={{ height: Math.max(4, (p.revenue / maxRevenue) * BAR_AREA) }}
                    title={
                      hideValues
                        ? p.label
                        : `${p.label}: ${formatMoney(p.revenue)} (${p.paymentsPaid} pagamento(s))`
                    }
                  />
                </>
              ) : (
                <>
                  <span className="text-[11px] font-medium text-slate-600">
                    <span className="text-blue-700">+{p.newMembers}</span>{" "}
                    <span className="text-slate-500">−{p.deactivated}</span>
                  </span>
                  <div className="flex w-full max-w-12 items-end gap-1">
                    <div
                      className="flex-1 rounded-t-md bg-blue-500"
                      style={{ height: Math.max(4, (p.newMembers / maxMembers) * BAR_AREA) }}
                      title={`${p.label}: ${p.newMembers} novo(s)`}
                    />
                    <div
                      className="flex-1 rounded-t-md bg-slate-300"
                      style={{ height: Math.max(4, (p.deactivated / maxMembers) * BAR_AREA) }}
                      title={`${p.label}: ${p.deactivated} desativado(s)`}
                    />
                  </div>
                </>
              )}
              <span className="text-[11px] text-muted-foreground">{p.label}</span>
            </div>
          ))}
        </div>
        {mode === "members" && (
          <div className="mt-3 flex justify-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-blue-500/80" /> Novos</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-slate-400/80" /> Desativados</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
