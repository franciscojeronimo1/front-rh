"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  Footprints,
  Loader2,
  MessageCircle,
  RefreshCw,
  Settings2,
  UserX,
  Wallet,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  getGymDashboard,
  markNotificationRead,
  runGymEvaluation,
  type GymDashboard,
} from "@/lib/api"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { AcademiaDashboardHeader } from "@/components/academia/academia-dashboard-header"
import { AcademiaDashboardKpiCard } from "@/components/academia/dashboard-kpi-card"
import { AcademiaDashboardQuickActions } from "@/components/academia/dashboard-quick-actions"
import { AcademiaDashboardAlertBanner } from "@/components/academia/dashboard-alert-banner"
import { AcademiaDashboardSkeleton } from "@/components/academia/academia-dashboard-skeleton"
import { NotificationItem } from "@/components/academia/notification-item"
import { NOTIFICATIONS_CHANGED_EVENT } from "@/components/academia/notification-bell"
import { DebtorsCard, MonthlyChartCard } from "@/components/academia/owner-dashboard"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import { formatDateBR, formatMoney, formatRelative, lastCheckInLabel, whatsappLink } from "@/lib/academia/format"

const WEEKDAY = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]

export default function AcademiaPainelPage() {
  const isAdmin = useIsAdmin()
  const [data, setData] = useState<GymDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")
  const [evaluating, setEvaluating] = useState(false)

  const load = useCallback(async (silent = false) => {
    try {
      setError("")
      if (!silent) setRefreshing(true)
      const res = await getGymDashboard()
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar o painel")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const onFocus = () => void load(true)
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [load])

  const handleEvaluate = async () => {
    try {
      setEvaluating(true)
      const { summary } = await runGymEvaluation()
      const parts = [
        summary.becameAtRisk ? `${summary.becameAtRisk} em risco` : null,
        summary.deactivated ? `${summary.deactivated} desativado(s)` : null,
        summary.backToActive ? `${summary.backToActive} voltaram a ativo` : null,
      ].filter(Boolean)
      toast.success(parts.length ? `Análise concluída: ${parts.join(", ")}` : "Análise concluída: nenhuma alteração")
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
      await load(true)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao analisar")
    } finally {
      setEvaluating(false)
    }
  }

  if (loading) {
    return <AcademiaDashboardSkeleton />
  }

  if (error && !data) {
    return (
      <div className={academiaDashboardLayout.page}>
        <div className="mx-auto max-w-3xl space-y-4">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button className="rounded-xl" onClick={() => { setLoading(true); void load() }}>
            Tentar novamente
          </Button>
        </div>
      </div>
    )
  }

  if (!data) return null
  const t = data.totals
  const f = data.finance
  const maxDay = Math.max(1, ...data.checkInsByDay.map((d) => d.count))
  const todayYmd = new Date().toLocaleDateString("en-CA")
  const subtitleExtra = isAdmin && f ? "Visão geral · alunos e financeiro" : "Visão geral da operação"

  return (
    <div className={academiaDashboardLayout.page}>
      <div className={academiaDashboardLayout.container}>
        <AcademiaDashboardHeader
          title="Painel da academia"
          subtitleExtra={subtitleExtra}
          onRefresh={() => void load(true)}
          isRefreshing={refreshing}
        />

        <AcademiaDashboardQuickActions />

        {(t.plansExpiringSoon > 0 || t.plansExpired > 0 || (t.paymentsOverdue > 0 && !f)) && (
          <div>
            <h2 className={`mb-3 ${academiaDashboardLayout.sectionLabel}`}>Requer atenção</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {t.plansExpiringSoon > 0 && (
                <AcademiaDashboardAlertBanner
                  href="/academia/alunos?status=PLAN_EXPIRING"
                  icon={CalendarClock}
                  accent="info"
                >
                  <strong className="font-semibold text-slate-900">{t.plansExpiringSoon}</strong> plano(s) vencendo
                  nos próximos dias
                </AcademiaDashboardAlertBanner>
              )}
              {t.plansExpired > 0 && (
                <AcademiaDashboardAlertBanner href="/academia/alunos?status=PLAN_EXPIRED" icon={CalendarClock} accent="danger">
                  <strong className="font-semibold text-slate-900">{t.plansExpired}</strong> aluno(s) ativo(s) com
                  plano vencido
                </AcademiaDashboardAlertBanner>
              )}
              {t.paymentsOverdue > 0 && !f && (
                <AcademiaDashboardAlertBanner href="/academia/alunos" icon={CalendarClock} accent="warning">
                  <strong className="font-semibold text-slate-900">{t.paymentsOverdue}</strong> mensalidade(s)
                  atrasada(s)
                </AcademiaDashboardAlertBanner>
              )}
            </div>
          </div>
        )}

        <div>
          <h2 className={`mb-3 ${academiaDashboardLayout.sectionLabel}`}>Alunos</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AcademiaDashboardKpiCard
              label="Alunos ativos"
              value={t.active}
              caption="Com matrícula em dia"
              icon={Activity}
              tone="ativos"
              href="/academia/alunos?status=ACTIVE"
            />
            <AcademiaDashboardKpiCard
              label="Em risco"
              value={t.atRisk}
              caption={`${data.rules.atRiskAfterDays}+ dias sem treinar`}
              icon={AlertTriangle}
              tone="risco"
              href="/academia/alunos?status=AT_RISK"
              valueClassName={t.atRisk > 0 ? "text-amber-600" : undefined}
            />
            <AcademiaDashboardKpiCard
              label="Inativos"
              value={t.inactive}
              caption={`${t.deactivatedThisMonth} desativado(s) no mês`}
              icon={UserX}
              tone="inativos"
              href="/academia/alunos?status=INACTIVE"
            />
            <AcademiaDashboardKpiCard
              label="Presenças hoje"
              value={t.checkInsToday}
              caption={`${t.newThisMonth} novo(s) no mês · ${t.checkInsWeek} na semana`}
              icon={Footprints}
              tone="presencas"
              href="/academia/checkin"
              highlight
            />
          </div>
        </div>

        {f && (
          <div>
            <h2 className={`mb-3 ${academiaDashboardLayout.sectionLabel}`}>Financeiro do mês</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" data-testid="finance-kpis">
              <AcademiaDashboardKpiCard
                label="Receita"
                value={formatMoney(f.revenueThisMonth)}
                caption={`${f.paymentsPaidThisMonth} pagamento(s) confirmado(s)`}
                icon={CircleDollarSign}
                tone="receita"
              />
              <AcademiaDashboardKpiCard
                label="A receber"
                value={formatMoney(f.openAmount)}
                caption={`${f.openCount} mensalidade(s) em aberto`}
                icon={Wallet}
                tone="aberto"
              />
              <AcademiaDashboardKpiCard
                label="Em atraso"
                value={formatMoney(f.overdueAmount)}
                caption={
                  f.overdueCount
                    ? `${f.overdueCount} parcela(s) · ${f.debtorsCount} aluno(s)`
                    : "Nenhuma parcela vencida"
                }
                icon={Clock}
                tone="atraso"
                valueClassName={f.overdueAmount > 0 ? "text-red-600" : undefined}
              />
            </div>
          </div>
        )}

        {f && (
          <div className="grid gap-6 lg:grid-cols-2">
            <DebtorsCard finance={f} />
            <MonthlyChartCard finance={f} />
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-5">
          <Card className={`${academiaDashboardLayout.card} lg:col-span-3`}>
            <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
              <div>
                <CardTitle className={academiaDashboardLayout.panelTitle}>Alunos em risco</CardTitle>
                <CardDescription className="text-slate-500">
                  Ausências prolongadas — contato proativo reduz cancelamentos
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm" className="rounded-lg border-slate-200">
                <Link href="/academia/alunos?status=AT_RISK">Ver lista</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {data.atRiskMembers.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600" strokeWidth={2} />
                  </div>
                  <p className="font-semibold text-slate-900">Frequência em dia</p>
                  <p className="text-sm text-slate-500">Nenhum aluno marcado como em risco.</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.atRiskMembers.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 py-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-sm font-semibold text-amber-800">
                        {m.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link href={`/academia/alunos/${m.id}`} className="truncate font-medium text-slate-900 hover:underline">
                          {m.name}
                        </Link>
                        <p className="text-xs text-amber-700">{lastCheckInLabel(m)}</p>
                      </div>
                      {whatsappLink(m.phone, m.name) && (
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="shrink-0 rounded-lg border-slate-200 text-slate-700"
                        >
                          <a href={whatsappLink(m.phone, m.name) ?? undefined} target="_blank" rel="noopener noreferrer">
                            <MessageCircle className="mr-1.5 h-4 w-4" /> Contato
                          </a>
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            <Card className={academiaDashboardLayout.card}>
              <CardHeader className="pb-2">
                <CardTitle className={academiaDashboardLayout.panelTitle}>Frequência da semana</CardTitle>
                <CardDescription className="text-slate-500">
                  Presenças por dia · {t.checkInsToday} hoje
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex h-36 items-end gap-2">
                  {data.checkInsByDay.map((d) => {
                    const date = new Date(`${d.date}T12:00:00`)
                    const isToday = d.date === todayYmd
                    return (
                      <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                        <span className="text-xs font-medium text-slate-600">{d.count}</span>
                        <div
                          className={`w-full rounded-t-md ${isToday ? "bg-primary" : "bg-primary/70"}`}
                          style={{ height: `${Math.max(4, (d.count / maxDay) * 100)}px` }}
                          title={`${formatDateBR(d.date)}: ${d.count} presença(s)`}
                        />
                        <span className="text-[11px] text-slate-500">{WEEKDAY[date.getDay()]}</span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className={academiaDashboardLayout.card}>
              <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
                <div>
                  <CardTitle className={academiaDashboardLayout.panelTitle}>Avisos recentes</CardTitle>
                  <CardDescription className="text-slate-500">
                    {t.unreadNotifications} não lido(s)
                  </CardDescription>
                </div>
                <Button asChild variant="outline" size="sm" className="rounded-lg border-slate-200">
                  <Link href="/academia/avisos">Ver todos</Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-1 px-3">
                {data.recentNotifications.length === 0 ? (
                  <p className="px-3 py-6 text-center text-sm text-slate-500">Nenhum aviso registrado.</p>
                ) : (
                  data.recentNotifications.map((n) => (
                    <NotificationItem
                      key={n.id}
                      notification={n}
                      compact
                      onClick={async () => {
                        if (n.readAt) return
                        await markNotificationRead(n.id).catch(() => {})
                        window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
                        void load(true)
                      }}
                    />
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className={`${academiaDashboardLayout.card} border border-slate-100`}>
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-slate-600">
              <p className="font-medium text-slate-800">Controle automático de frequência</p>
              <p className="mt-1 text-slate-500">
                Em risco após <span className="font-medium text-slate-700">{data.rules.atRiskAfterDays} dias</span>
                {data.rules.autoDeactivate ? (
                  <>
                    {" "}
                    · desativa após{" "}
                    <span className="font-medium text-slate-700">{data.rules.inactiveAfterDays} dias</span>
                  </>
                ) : (
                  " · desativação automática desligada"
                )}
                . Última análise:{" "}
                {data.lastEvaluatedAt ? formatRelative(data.lastEvaluatedAt) : "aguardando primeira execução"}.
              </p>
            </div>
            {isAdmin && (
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-lg border-slate-200"
                  onClick={handleEvaluate}
                  disabled={evaluating}
                >
                  {evaluating ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-1.5 h-4 w-4" />
                  )}
                  Rodar análise
                </Button>
                <Button asChild variant="outline" size="sm" className="rounded-lg border-slate-200">
                  <Link href="/academia/configuracoes">
                    <Settings2 className="mr-1.5 h-4 w-4" /> Configurar regras
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}