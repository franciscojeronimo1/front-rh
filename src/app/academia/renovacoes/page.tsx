"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import {
  CalendarClock,
  Check,
  Loader2,
  MessageCircle,
  RefreshCw,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import {
  createMembership,
  getGymMembers,
  getMembershipPlans,
  type GymMember,
  type MemberFilter,
  type MembershipPlan,
  type PaymentMethod,
} from "@/lib/api"
import { MemberStatusBadge, ToneText } from "@/components/academia/member-status-badge"
import { MembershipDialog } from "@/components/academia/membership-dialog"
import { effectiveStatus, PAYMENT_METHOD_LABEL, planLabel, whatsappLink } from "@/lib/academia/format"
import { formatPhone } from "@/lib/schemas/client"
import { cn } from "@/lib/utils"

type ViewFilter = "PLAN_EXPIRING" | "PLAN_EXPIRED"

const LIMIT = 100

export default function RenovacoesPage() {
  const [view, setView] = useState<ViewFilter>("PLAN_EXPIRING")
  const [members, setMembers] = useState<GymMember[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const [plans, setPlans] = useState<MembershipPlan[]>([])
  const [planId, setPlanId] = useState("")
  const [markPaid, setMarkPaid] = useState(false)
  const [method, setMethod] = useState<PaymentMethod>("PIX")
  const [bulkRunning, setBulkRunning] = useState(false)

  const [dialogMember, setDialogMember] = useState<GymMember | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getGymMembers({ status: view as MemberFilter, page: 1, limit: LIMIT })
      setMembers(res.members)
      setSelected(new Set())
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar")
      setMembers([])
    } finally {
      setLoading(false)
    }
  }, [view])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    getMembershipPlans(true)
      .then((r) => {
        setPlans(r.plans)
        setPlanId((prev) => prev || r.plans[0]?.id || "")
      })
      .catch(() => setPlans([]))
  }, [])

  const allSelected = members.length > 0 && selected.size === members.length
  const someSelected = selected.size > 0

  const toggleAll = () => {
    if (allSelected) setSelected(new Set())
    else setSelected(new Set(members.map((m) => m.id)))
  }

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectedList = useMemo(
    () => members.filter((m) => selected.has(m.id)),
    [members, selected]
  )

  const bulkRenew = async () => {
    if (!planId) {
      toast.error("Escolha o plano para renovação")
      return
    }
    if (selectedList.length === 0) {
      toast.error("Selecione ao menos um aluno")
      return
    }
    setBulkRunning(true)
    let ok = 0
    let fail = 0
    for (const m of selectedList) {
      try {
        await createMembership(m.id, {
          planId,
          paid: markPaid,
          ...(markPaid ? { paymentMethod: method } : {}),
        })
        ok++
      } catch {
        fail++
      }
    }
    setBulkRunning(false)
    if (ok) toast.success(`${ok} renovação(ões) concluída(s)`)
    if (fail) toast.error(`${fail} falha(s) — confira a ficha do aluno`)
    void load()
  }

  return (
    <div className="min-h-screen bg-background p-3 md:p-5">
      <div className="mx-auto max-w-5xl space-y-2.5">
        <div>
          <h1 className="text-xl font-bold tracking-tight md:text-2xl">Renovações da semana</h1>
          <p className="mt-0.5 text-xs text-muted-foreground md:text-sm">
            Vencendo ou vencido — seleção em lote ou renovação individual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["PLAN_EXPIRING", "Vencendo"],
              ["PLAN_EXPIRED", "Vencido"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setView(value)}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors sm:text-sm",
                view === value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background hover:bg-muted"
              )}
            >
              {label}
            </button>
          ))}
          <Button variant="outline" size="sm" className="ml-auto h-8 rounded-lg px-2.5 text-xs" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", loading && "animate-spin")} /> Atualizar
          </Button>
        </div>

        <div className="rounded-xl border bg-card px-3 py-2 shadow-sm">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3">
            <div className="min-w-0 flex-1">
              <Label htmlFor="bulk-plan" className="sr-only">
                Plano
              </Label>
              <Select value={planId} onValueChange={setPlanId} disabled={plans.length === 0 || bulkRunning}>
                <SelectTrigger id="bulk-plan" className="h-9 w-full text-sm">
                  <SelectValue placeholder="Plano para renovação" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {plans.length === 0 && (
              <p className="text-[11px] text-muted-foreground lg:hidden">
                <Link href="/academia/planos" className="text-primary underline-offset-2 hover:underline">
                  Cadastre um plano
                </Link>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="bulk-paid"
                  checked={markPaid}
                  disabled={bulkRunning}
                  onCheckedChange={(v) => setMarkPaid(v === true)}
                />
                <Label
                  htmlFor="bulk-paid"
                  className="cursor-pointer text-sm font-medium leading-none"
                  title="Desmarcado, gera mensalidade pendente"
                >
                  Já recebeu o pagamento
                </Label>
              </div>
              <Select
                value={method}
                onValueChange={(v) => setMethod(v as PaymentMethod)}
                disabled={!markPaid || bulkRunning}
              >
                <SelectTrigger
                  id="bulk-method"
                  className={cn("h-9 w-[8.5rem] text-sm", !markPaid && "opacity-50")}
                  aria-label="Forma de pagamento"
                >
                  <SelectValue placeholder="Forma" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_METHOD_LABEL).map(([k, label]) => (
                    <SelectItem key={k} value={k}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              size="sm"
              className="h-9 shrink-0 rounded-lg px-4 lg:ml-auto"
              disabled={!someSelected || !planId || bulkRunning}
              onClick={() => void bulkRenew()}
            >
              {bulkRunning ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Check className="mr-1.5 h-3.5 w-3.5" />}
              Renovar {someSelected ? `(${selected.size})` : ""}
            </Button>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={4} />
        ) : members.length === 0 ? (
          <Card className="rounded-xl">
            <CardContent className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
              <CalendarClock className="h-8 w-8 text-muted-foreground/50" />
              Nenhum aluno neste filtro agora.
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden rounded-xl shadow-sm">
            <div className="flex items-center gap-2 border-b bg-muted/30 px-3 py-1.5">
              <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Selecionar todos" />
              <span className="text-xs text-muted-foreground">
                {members.length} aluno{members.length === 1 ? "" : "s"}
              </span>
            </div>
            <ul className="divide-y">
              {members.map((m) => {
                const plan = planLabel(m)
                const wa = whatsappLink(m.phone, m.name, "plan")
                return (
                  <li key={m.id} className="flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2">
                    <Checkbox
                      checked={selected.has(m.id)}
                      onCheckedChange={() => toggleOne(m.id)}
                      aria-label={`Selecionar ${m.name}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Link href={`/academia/alunos/${m.id}`} className="truncate text-sm font-semibold hover:underline">
                          {m.name}
                        </Link>
                        <MemberStatusBadge status={effectiveStatus(m)} className="hidden shrink-0 px-1.5 py-0 text-[10px] sm:inline-flex" />
                      </div>
                      <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                        {m.phone ? formatPhone(m.phone) : "Sem telefone"} · {m.planName ?? "Sem plano"} ·{" "}
                        <ToneText tone={plan.tone}>{plan.text}</ToneText>
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {wa && (
                        <Button asChild size="sm" variant="ghost" className="h-8 w-8 px-0 sm:w-auto sm:px-2">
                          <a href={wa} target="_blank" rel="noopener noreferrer" title="WhatsApp">
                            <MessageCircle className="h-3.5 w-3.5 sm:mr-1" />
                            <span className="hidden sm:inline">Zap</span>
                          </a>
                        </Button>
                      )}
                      <Button size="sm" variant="secondary" className="h-8 px-2.5 text-xs" onClick={() => setDialogMember(m)}>
                        Renovar
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
            {members.length >= LIMIT && (
              <p className="border-t px-4 py-2 text-center text-xs text-muted-foreground">
                Mostrando até {LIMIT} alunos. Use Alunos → filtro para ver mais.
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
    </div>
  )
}