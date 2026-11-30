"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { toast } from "sonner"
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  DoorClosed,
  Footprints,
  Loader2,
  MessageCircle,
  QrCode,
  RefreshCw,
  UserCheck,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import {
  createCheckIn,
  dismissGymTodayAction,
  getGymTodayActions,
  getMemberPayments,
  type GymMember,
  type GymPayment,
  type GymTodayAction,
  type GymTodayActionsResponse,
  type TodayActionKind,
} from "@/lib/api"
import { InfoTip } from "@/components/ui/info-tip"
import { MembershipDialog } from "@/components/academia/membership-dialog"
import { PixChargeDialog } from "@/components/academia/pix-charge-dialog"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import { formatMoney, formatTimeBR, whatsappLink } from "@/lib/academia/format"
import { formatPhone } from "@/lib/schemas/client"
import { cn } from "@/lib/utils"

type FilterKey = "ALL" | "BILLING" | "PLAN" | "RISK" | "ACCESS"

const KIND_STYLES: Record<TodayActionKind, { badge: string; icon: typeof CreditCard }> = {
  PAYMENT_OVERDUE: { badge: "bg-red-100 text-red-800", icon: CreditCard },
  PLAN_EXPIRED: { badge: "bg-red-50 text-red-700 ring-1 ring-red-200", icon: CalendarClock },
  PLAN_EXPIRING: { badge: "bg-amber-100 text-amber-900", icon: CalendarClock },
  AT_RISK: { badge: "bg-amber-50 text-amber-800 ring-1 ring-amber-200", icon: Footprints },
  ACCESS_DENIED: { badge: "bg-slate-100 text-slate-800", icon: DoorClosed },
}

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "ALL", label: "Todos" },
  { key: "BILLING", label: "Cobrança" },
  { key: "PLAN", label: "Plano" },
  { key: "RISK", label: "Frequência" },
  { key: "ACCESS", label: "Catraca" },
]

function matchesFilter(item: GymTodayAction, filter: FilterKey) {
  if (filter === "ALL") return true
  if (filter === "BILLING") return item.kind === "PAYMENT_OVERDUE"
  if (filter === "PLAN") return item.kind === "PLAN_EXPIRED" || item.kind === "PLAN_EXPIRING"
  if (filter === "RISK") return item.kind === "AT_RISK"
  return item.kind === "ACCESS_DENIED"
}

export default function AcaoHojePage() {
  const isAdmin = useIsAdmin()
  const [data, setData] = useState<GymTodayActionsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterKey>("ALL")
  const [dialogMember, setDialogMember] = useState<GymMember | null>(null)
  const [pixPayment, setPixPayment] = useState<GymPayment | null>(null)
  const [pixMember, setPixMember] = useState<{ name: string; phone: string | null } | null>(null)
  const [actingId, setActingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await getGymTodayActions())
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar")
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const items = useMemo(
    () => (data?.items ?? []).filter((i) => matchesFilter(i, filter)),
    [data?.items, filter]
  )

  const todayLabel = useMemo(() => {
    try {
      return format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })
    } catch {
      return data?.date ?? ""
    }
  }, [data?.date])

  const openPix = async (item: GymTodayAction) => {
    if (!item.paymentId || !item.memberId || !item.member) return
    try {
      const res = await getMemberPayments(item.memberId)
      const payment = res.payments.find((p) => p.id === item.paymentId)
      if (!payment) {
        toast.error("Mensalidade não encontrada")
        return
      }
      setPixMember({ name: item.member.name, phone: item.member.phone })
      setPixPayment(payment)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao abrir Pix")
    }
  }

  const registerPresence = async (item: GymTodayAction) => {
    if (!item.memberId) return
    setActingId(item.id)
    try {
      await createCheckIn(item.memberId)
      toast.success(`Presença de ${item.member?.name ?? "aluno"} registrada`)
      void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao registrar")
    } finally {
      setActingId(null)
    }
  }

  const markResolved = async (item: GymTodayAction) => {
    setActingId(`resolve-${item.id}`)
    try {
      await dismissGymTodayAction(item.id)
      toast.success("Marcado como resolvido — some da lista até amanhã")
      void load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao marcar")
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className={academiaDashboardLayout.page}>
      <div className={`${academiaDashboardLayout.container} max-w-5xl`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 md:text-2xl">Ação de hoje</h1>
              <InfoTip
                side="bottom"
                content="Lista do que precisa de atenção hoje: cobrança, plano, quem sumiu e negações na catraca. Use Resolvido quando já tratou o caso — some da lista até amanhã (se o problema continuar, volta automaticamente)."
              />
            </div>
            <p className="mt-0.5 text-xs capitalize text-muted-foreground sm:text-sm">{todayLabel}</p>
          </div>
          <Button variant="outline" size="sm" className="h-9 rounded-lg" onClick={() => void load()} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            <span className="ml-2">Atualizar</span>
          </Button>
        </div>

        {data && (
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Card className="rounded-xl border-0 shadow-sm">
              <CardContent className="p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Pendências</p>
                <p className="text-xl font-bold text-slate-900">{data.stats.total}</p>
                <p className="text-[11px] text-muted-foreground">{data.stats.urgent} urgente(s)</p>
              </CardContent>
            </Card>
            <Card className="rounded-xl border-0 shadow-sm">
              <CardContent className="p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Presenças</p>
                <p className="text-xl font-bold text-slate-900">{data.stats.checkInsToday}</p>
                <p className="text-[11px] text-muted-foreground">hoje</p>
              </CardContent>
            </Card>
            <Card className="rounded-xl border-0 shadow-sm">
              <CardContent className="p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Negadas</p>
                <p className="text-xl font-bold text-slate-900">{data.stats.deniedToday}</p>
                <p className="text-[11px] text-muted-foreground">na catraca</p>
              </CardContent>
            </Card>
            <Card className="rounded-xl border-0 shadow-sm">
              <CardContent className="p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {isAdmin ? "Recebido hoje" : "Pagamentos"}
                </p>
                <p className="text-xl font-bold text-slate-900">
                  {isAdmin ? formatMoney(data.stats.revenueToday) : data.stats.paymentsPaidToday}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {data.stats.paymentsPaidToday} confirmado(s)
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors sm:text-sm",
                filter === f.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background hover:border-muted-foreground/30 hover:bg-muted"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading && !data ? (
          <div className="mt-4">
            <TableSkeleton rows={8} columns={3} />
          </div>
        ) : items.length === 0 ? (
          <Card className="mt-4 rounded-xl">
            <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
              <ClipboardList className="h-10 w-10 text-muted-foreground/40" />
              <p className="font-medium text-slate-900">Nada pendente neste filtro</p>
              <p className="text-sm text-muted-foreground">Bom sinal — ou troque o filtro acima.</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="mt-4 overflow-hidden rounded-xl shadow-sm">
            <ul className="divide-y divide-slate-100">
              {items.map((item) => {
                const member = item.member
                const style = KIND_STYLES[item.kind]
                const wa =
                  member && whatsappLink(member.phone, member.name, item.kind.includes("PLAN") ? "plan" : "miss")
                const time =
                  item.occurredAt ? formatTimeBR(item.occurredAt) : null
                return (
                  <li key={item.id} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3">
                    <span
                      className={cn(
                        "inline-flex w-fit shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                        style.badge
                      )}
                    >
                      {item.title}
                      {time ? ` · ${time}` : ""}
                    </span>
                    <div className="min-w-0 flex-1">
                      {member ? (
                        <Link
                          href={`/academia/alunos/${member.id}`}
                          className="cursor-pointer text-sm font-semibold hover:underline"
                        >
                          {member.name}
                        </Link>
                      ) : (
                        <span className="text-sm font-semibold text-muted-foreground">Visitante / desconhecido</span>
                      )}
                      <p className="truncate text-xs text-muted-foreground">
                        {member?.phone ? formatPhone(member.phone) : "Sem telefone"} · {item.detail}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 sm:shrink-0">
                      {wa && (
                        <Button asChild size="sm" variant="outline" className="h-8 px-2.5 text-xs">
                          <a href={wa} target="_blank" rel="noopener noreferrer">
                            <MessageCircle className="mr-1 h-3.5 w-3.5" /> Zap
                          </a>
                        </Button>
                      )}
                      {member && item.kind !== "ACCESS_DENIED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 px-2.5 text-xs"
                          disabled={actingId !== null}
                          onClick={() => void registerPresence(item)}
                        >
                          {actingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserCheck className="mr-1 h-3.5 w-3.5" />
                          )}
                          Presença
                        </Button>
                      )}
                      {member && (item.kind === "PLAN_EXPIRED" || item.kind === "PLAN_EXPIRING") && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-8 px-2.5 text-xs"
                          onClick={() => setDialogMember(member)}
                        >
                          Renovar
                        </Button>
                      )}
                      {isAdmin &&
                        data?.pixEnabled &&
                        item.kind === "PAYMENT_OVERDUE" &&
                        item.paymentId && (
                          <Button
                            size="sm"
                            className="h-8 border-emerald-300 bg-emerald-50 px-2.5 text-xs text-emerald-800 hover:bg-emerald-100"
                            onClick={() => void openPix(item)}
                          >
                            <QrCode className="mr-1 h-3.5 w-3.5" /> Pix
                          </Button>
                        )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2.5 text-xs text-muted-foreground hover:bg-emerald-50 hover:text-emerald-800"
                        title="Marcar como resolvido (some da lista hoje)"
                        disabled={actingId !== null}
                        onClick={() => void markResolved(item)}
                      >
                        {actingId === `resolve-${item.id}` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                        )}
                        Resolvido
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
            {data?.stats.truncated && (
              <p className="border-t px-3 py-2 text-center text-[11px] text-muted-foreground">
                Mostrando as prioridades mais altas. Use Alunos e Financeiro para listas completas.
              </p>
            )}
          </Card>
        )}
      </div>

      <MembershipDialog
        member={dialogMember}
        open={dialogMember !== null}
        onOpenChange={(o) => !o && setDialogMember(null)}
        onSaved={() => {
          setDialogMember(null)
          void load()
        }}
      />

      <PixChargeDialog
        open={!!pixPayment}
        onOpenChange={(open) => {
          if (!open) {
            setPixPayment(null)
            setPixMember(null)
            void load()
          }
        }}
        payment={pixPayment}
        member={pixMember ?? { name: "", phone: null }}
        onPaid={() => void load()}
      />
    </div>
  )
}