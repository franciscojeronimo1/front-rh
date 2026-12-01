"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { CircleDollarSign, Clock, Eye, EyeOff, Loader2, RefreshCw, TrendingDown, TrendingUp, Wallet } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  getGymDashboard,
  getGymFinanceSummary,
  type GymDashboardFinance,
  type GymFinanceMonthSummary,
} from "@/lib/api"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { AcademiaPageHeader } from "@/components/academia/academia-page-header"
import { AcademiaDashboardKpiCard } from "@/components/academia/dashboard-kpi-card"
import { DebtorsCard, MonthlyChartCard } from "@/components/academia/owner-dashboard"
import { FinanceExpensesCard } from "@/components/academia/finance-expenses-card"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import { formatMoney } from "@/lib/academia/format"
import { maskFinanceDisplay, useHideFinanceValues } from "@/hooks/useHideFinanceValues"
import { formatMonthCompare, previousMonthYm } from "@/lib/academia/finance-compare"

const currentMonth = () => format(new Date(), "yyyy-MM")

export default function AcademiaFinanceiroPage() {
  const isAdmin = useIsAdmin()
  const { hidden: hideFinance, toggle: toggleHideFinance } = useHideFinanceValues()
  const [month, setMonth] = useState(currentMonth)
  const [summary, setSummary] = useState<GymFinanceMonthSummary | null>(null)
  const [prevSummary, setPrevSummary] = useState<GymFinanceMonthSummary | null>(null)
  const [finance, setFinance] = useState<GymDashboardFinance | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(true)
  const [loadingCharts, setLoadingCharts] = useState(true)
  const [error, setError] = useState("")

  const isCurrentMonth = month === currentMonth()

  const loadCharts = useCallback(async () => {
    try {
      setLoadingCharts(true)
      const res = await getGymDashboard()
      setFinance(res.finance)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar")
    } finally {
      setLoadingCharts(false)
    }
  }, [])

  const loadSummary = useCallback(async () => {
    try {
      setError("")
      setLoadingSummary(true)
      const prevYm = previousMonthYm(month)
      const [res, resPrev] = await Promise.all([
        getGymFinanceSummary(month),
        prevYm ? getGymFinanceSummary(prevYm).catch(() => null) : Promise.resolve(null),
      ])
      setSummary(res.summary)
      setPrevSummary(resPrev?.summary ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar resumo")
      setSummary(null)
      setPrevSummary(null)
    } finally {
      setLoadingSummary(false)
    }
  }, [month])

  useEffect(() => {
    void loadCharts()
  }, [loadCharts])

  useEffect(() => {
    if (isAdmin) void loadSummary()
  }, [loadSummary, isAdmin])

  const refreshAll = () => {
    void loadCharts()
    void loadSummary()
  }

  const revenueCompare = useMemo(
    () =>
      summary && !hideFinance
        ? formatMonthCompare(summary.revenue, prevSummary?.revenue, true)
        : null,
    [summary, prevSummary, hideFinance]
  )
  const openCompare = useMemo(
    () =>
      summary && !hideFinance
        ? formatMonthCompare(summary.openAmount, prevSummary?.openAmount, false)
        : null,
    [summary, prevSummary, hideFinance]
  )
  const overdueCompare = useMemo(
    () =>
      summary && !hideFinance
        ? formatMonthCompare(summary.overdueAmount, prevSummary?.overdueAmount, false)
        : null,
    [summary, prevSummary, hideFinance]
  )
  const expensesCompare = useMemo(
    () =>
      summary && !hideFinance
        ? formatMonthCompare(summary.expensesTotal, prevSummary?.expensesTotal, false)
        : null,
    [summary, prevSummary, hideFinance]
  )
  const netCompare = useMemo(
    () =>
      summary && !hideFinance
        ? formatMonthCompare(summary.netBalance, prevSummary?.netBalance, true)
        : null,
    [summary, prevSummary, hideFinance]
  )

  const monthLabel = useMemo(() => {
    if (summary?.label) return summary.label
    const [y, m] = month.split("-")
    if (!y || !m) return month
    return `${m}/${y.slice(2)}`
  }, [summary, month])

  if (!isAdmin) {
    return (
      <div className={academiaDashboardLayout.page}>
        <div className={`${academiaDashboardLayout.container} max-w-3xl`}>
          <AcademiaPageHeader
            title="Financeiro"
            subtitle="Receita, inadimplência e histórico de mensalidades."
          />
          <Alert>
            <AlertDescription>
              Apenas o administrador da academia vê o financeiro.{" "}
              <Link href="/academia" className="font-medium text-primary underline-offset-2 hover:underline">
                Voltar ao painel
              </Link>
            </AlertDescription>
          </Alert>
        </div>
      </div>
    )
  }

  return (
    <div className={academiaDashboardLayout.page}>
      <div className={academiaDashboardLayout.container}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <AcademiaPageHeader
            title="Financeiro"
            subtitle="Receita de alunos, despesas da operação e resultado do mês."
            help="Receita: mensalidades pagas no mês. Despesas: o que você lançou neste mês (incluindo fixas). Resultado: receita menos despesas."
          />
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-2 rounded-lg"
              onClick={toggleHideFinance}
              aria-pressed={hideFinance}
              title={hideFinance ? "Mostrar valores" : "Ocultar valores"}
            >
              {hideFinance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {hideFinance ? "Mostrar valores" : "Ocultar valores"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 rounded-lg"
              onClick={refreshAll}
              disabled={loadingSummary || loadingCharts}
            >
              {loadingSummary || loadingCharts ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              <span className="ml-2 hidden sm:inline">Atualizar</span>
            </Button>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <div className="max-w-[220px] flex-1 space-y-1.5">
              <Label htmlFor="finance-month">Mês de referência</Label>
              <Input
                id="finance-month"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="h-9 rounded-lg"
              />
            </div>
            {!isCurrentMonth && (
              <Button type="button" variant="outline" size="sm" className="h-9 rounded-lg" onClick={() => setMonth(currentMonth())}>
                Mês atual
              </Button>
            )}
          </div>

          {loadingSummary && !summary ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : summary ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5" data-testid="finance-kpis">
              <AcademiaDashboardKpiCard
                label={`Receita · ${monthLabel}`}
                value={maskFinanceDisplay(formatMoney(summary.revenue), hideFinance)}
                caption={`${summary.paymentsPaid} pagamento(s) confirmado(s) neste mês`}
                icon={CircleDollarSign}
                tone="receita"
                help="Soma das mensalidades marcadas como pagas com data de recebimento dentro do mês selecionado."
                compare={revenueCompare ?? undefined}
              />
              <AcademiaDashboardKpiCard
                label={`Despesas · ${monthLabel}`}
                value={maskFinanceDisplay(formatMoney(summary.expensesTotal), hideFinance)}
                caption={
                  summary.expenseCount
                    ? `${summary.expenseCount} lançamento(s) de custo`
                    : "Nenhuma despesa lançada"
                }
                icon={TrendingDown}
                tone="despesas"
                help="Soma das despesas que você registrou com data de pagamento dentro do mês selecionado."
                compare={expensesCompare ?? undefined}
              />
              <AcademiaDashboardKpiCard
                label={`Resultado · ${monthLabel}`}
                value={maskFinanceDisplay(formatMoney(summary.netBalance), hideFinance)}
                caption="Receita de mensalidades menos despesas do mês"
                icon={TrendingUp}
                tone="resultado"
                valueClassName={summary.netBalance >= 0 ? "text-emerald-700" : "text-red-600"}
                help="Indicador de caixa operacional do mês — não inclui o que ainda está a receber ou em atraso."
                compare={netCompare ?? undefined}
              />
              <AcademiaDashboardKpiCard
                label={`A receber · ${monthLabel}`}
                value={maskFinanceDisplay(formatMoney(summary.openAmount), hideFinance)}
                caption={
                  isCurrentMonth
                    ? `${summary.openCount} mensalidade(s) com vencimento ainda neste mês`
                    : summary.openCount
                      ? `${summary.openCount} com vencimento futuro naquele mês (hoje)`
                      : "Nada a vencer naquele mês"
                }
                icon={Wallet}
                tone="aberto"
                help="Mensalidades em aberto com vencimento no mês escolhido que ainda não passaram da data de hoje. Em meses passados, em geral fica zerado."
                compare={openCompare ?? undefined}
              />
              <AcademiaDashboardKpiCard
                label={`Em atraso · ${monthLabel}`}
                value={maskFinanceDisplay(formatMoney(summary.overdueAmount), hideFinance)}
                caption={
                  summary.overdueCount
                    ? `${summary.overdueCount} parcela(s) vencidas no mês e não pagas`
                    : "Nenhuma parcela vencida naquele mês"
                }
                icon={Clock}
                tone="atraso"
                valueClassName={summary.overdueAmount > 0 ? "text-red-600" : undefined}
                help="Mensalidades em aberto que venciam no mês selecionado e já passaram da data de hoje (ainda não pagas)."
                compare={overdueCompare ?? undefined}
              />
            </div>
          ) : null}

          <FinanceExpensesCard month={month} hideValues={hideFinance} onMutate={() => void loadSummary()} />
        </div>

        {loadingCharts && !finance ? (
          <p className="mt-6 text-sm text-muted-foreground">Carregando gráficos…</p>
        ) : finance ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <DebtorsCard finance={finance} hideValues={hideFinance} />
            <MonthlyChartCard finance={finance} hideValues={hideFinance} />
          </div>
        ) : null}
      </div>
    </div>
  )
}