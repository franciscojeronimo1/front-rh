"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { CircleDollarSign, Clock, Eye, EyeOff, Loader2, RefreshCw, TrendingDown, TrendingUp, Wallet } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  getGymDashboard,
  getGymFinanceSummary,
  type GymDashboardFinance,
  type GymFinanceMonthSummary,
  type GymFinancePaymentKind,
} from "@/lib/api"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { AcademiaPageHeader } from "@/components/academia/academia-page-header"
import { AcademiaDashboardKpiCard } from "@/components/academia/dashboard-kpi-card"
import { DebtorsCard, MonthlyChartCard } from "@/components/academia/owner-dashboard"
import { FinanceExpensesCard } from "@/components/academia/finance-expenses-card"
import { FinancePaymentsDialog } from "@/components/academia/finance-payments-dialog"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import { formatMoney } from "@/lib/academia/format"
import { maskFinanceDisplay, useHideFinanceValues } from "@/hooks/useHideFinanceValues"
import { formatMonthCompare, previousMonthYm } from "@/lib/academia/finance-compare"

const currentMonth = () => format(new Date(), "yyyy-MM")

const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}

function splitMonth(ym: string) {
  const [year, month] = ym.split("-")
  return {
    year: year || String(new Date().getFullYear()),
    month: month || "01",
  }
}

function resultCompare(current: number, previous: number) {
  if (current === previous) {
    return { text: "Igual ao mês passado", className: "text-slate-500" }
  }
  const better = current > previous
  const className = better ? "text-emerald-700" : "text-amber-800"
  if (current < 0 && previous < 0) {
    return {
      text: better ? "Faltou menos que o mês passado" : "Faltou mais que o mês passado",
      className,
    }
  }
  if (current >= 0 && previous >= 0) {
    return {
      text: better ? "Sobrou mais que o mês passado" : "Sobrou menos que o mês passado",
      className,
    }
  }
  return {
    text: current >= 0 ? "Passou a sobrar" : "Passou a faltar",
    className,
  }
}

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
  const [paymentList, setPaymentList] = useState<GymFinancePaymentKind | null>(null)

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
  const netCompare = useMemo(() => {
    if (!summary || hideFinance || prevSummary == null) return null
    return resultCompare(summary.netBalance, prevSummary.netBalance)
  }, [summary, prevSummary, hideFinance])

  const selectedMonth = splitMonth(month)
  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear()
    const selectedYear = Number(selectedMonth.year)
    const start = Math.min(currentYear - 3, Number.isFinite(selectedYear) ? selectedYear : currentYear)
    const end = Math.max(currentYear + 1, Number.isFinite(selectedYear) ? selectedYear : currentYear)
    const years: string[] = []
    for (let year = start; year <= end; year += 1) years.push(String(year))
    return years
  }, [selectedMonth.year])

  if (!isAdmin) {
    return (
      <div className={academiaDashboardLayout.page}>
        <div className={`${academiaDashboardLayout.container} max-w-3xl`}>
          <AcademiaPageHeader
            title="Financeiro"
            subtitle="Quanto entrou, quanto saiu e quem ainda não pagou."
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
            subtitle="Veja o que entrou, o que saiu e o que sobrou no mês."
            help="Entrou: mensalidades pagas no mês. Saiu: despesas lançadas, inclusive as que se repetem. Sobrou: o que entrou menos o que saiu."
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
            <div className="space-y-1.5">
              <Label htmlFor="finance-month">Mês</Label>
              <div className="flex gap-2">
                <Select
                  value={selectedMonth.month}
                  onValueChange={(value) => setMonth(`${selectedMonth.year}-${value}`)}
                >
                  <SelectTrigger id="finance-month" className="h-9 w-[150px] rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTH_NAMES.map((name, index) => (
                      <SelectItem key={name} value={String(index + 1).padStart(2, "0")}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={selectedMonth.year}
                  onValueChange={(value) => setMonth(`${value}-${selectedMonth.month}`)}
                >
                  <SelectTrigger id="finance-year" aria-label="Ano" className="h-9 w-[100px] rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((year) => (
                      <SelectItem key={year} value={year}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
                label="Entrou"
                value={maskFinanceDisplay(formatMoney(summary.revenue), hideFinance)}
                caption={
                  summary.paymentsPaid
                    ? `${plural(summary.paymentsPaid, "mensalidade paga", "mensalidades pagas")} neste mês`
                    : "Nenhuma mensalidade paga neste mês"
                }
                icon={CircleDollarSign}
                tone="receita"
                help="Soma das mensalidades pagas neste mês. Conta pela data em que o pagamento entrou."
                compare={revenueCompare ?? undefined}
                onOpen={() => setPaymentList("paid")}
                actionLabel="Ver quem pagou"
              />
              <AcademiaDashboardKpiCard
                label="Saiu"
                value={maskFinanceDisplay(formatMoney(summary.expensesTotal), hideFinance)}
                caption={
                  summary.expenseCount
                    ? plural(summary.expenseCount, "despesa lançada", "despesas lançadas")
                    : "Nenhuma despesa lançada"
                }
                icon={TrendingDown}
                tone="despesas"
                help="Soma das despesas com data de pagamento neste mês, inclusive aluguel e outros custos que se repetem."
                compare={expensesCompare ?? undefined}
              />
              <AcademiaDashboardKpiCard
                label={summary.netBalance >= 0 ? "Sobrou" : "Faltou"}
                value={maskFinanceDisplay(formatMoney(Math.abs(summary.netBalance)), hideFinance)}
                caption={
                  summary.netBalance >= 0
                    ? "O que entrou menos o que saiu. Ainda não conta o que falta receber."
                    : "As despesas deste mês passaram o que entrou das mensalidades."
                }
                icon={TrendingUp}
                tone="resultado"
                valueClassName={summary.netBalance >= 0 ? "text-emerald-700" : "text-red-600"}
                help="Sobrou quando as mensalidades pagas cobriram as despesas. Faltou quando as despesas foram maiores."
                compare={netCompare ?? undefined}
              />
              <AcademiaDashboardKpiCard
                label="Ainda vai vencer"
                value={maskFinanceDisplay(formatMoney(summary.openAmount), hideFinance)}
                caption={
                  summary.openCount
                    ? `${plural(summary.openCount, "mensalidade", "mensalidades")} deste mês ainda no prazo`
                    : "Nenhuma mensalidade deste mês ainda no prazo"
                }
                icon={Wallet}
                tone="aberto"
                help="Mensalidades em aberto que vencem neste mês e ainda não passaram da data de hoje. Em mês passado, esse número costuma ficar zerado."
                compare={openCompare ?? undefined}
                onOpen={() => setPaymentList("open")}
                actionLabel="Ver quem ainda vai pagar"
              />
              <AcademiaDashboardKpiCard
                label="Venceu e não pagou"
                value={maskFinanceDisplay(formatMoney(summary.overdueAmount), hideFinance)}
                caption={
                  summary.overdueCount
                    ? `${plural(summary.overdueCount, "mensalidade vencida", "mensalidades vencidas")} e ainda em aberto`
                    : "Nenhuma mensalidade deste mês ficou em atraso"
                }
                icon={Clock}
                tone="atraso"
                valueClassName={summary.overdueAmount > 0 ? "text-red-600" : undefined}
                help="Mensalidades que venciam neste mês, a data já passou e o pagamento ainda não entrou."
                compare={overdueCompare ?? undefined}
                onOpen={() => setPaymentList("overdue")}
                actionLabel="Ver quem não pagou"
              />
            </div>
          ) : null}

          <FinanceExpensesCard month={month} hideValues={hideFinance} onMutate={() => void loadSummary()} />
        </div>

        {loadingCharts && !finance ? (
          <p className="mt-6 text-sm text-muted-foreground">Carregando gráficos…</p>
        ) : finance ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <DebtorsCard
              finance={finance}
              hideValues={hideFinance}
              title="Alunos em atraso"
              note="Esta lista é de hoje. Ela não muda quando você escolhe outro mês acima."
            />
            <MonthlyChartCard
              finance={finance}
              hideValues={hideFinance}
              note="O gráfico mostra os últimos meses. Ele não muda quando você escolhe outro mês acima."
            />
          </div>
        ) : null}

        <FinancePaymentsDialog
          key={paymentList ? `${month}-${paymentList}` : "closed"}
          month={month}
          kind={paymentList}
          hideValues={hideFinance}
          onClose={() => setPaymentList(null)}
        />
      </div>
    </div>
  )
}