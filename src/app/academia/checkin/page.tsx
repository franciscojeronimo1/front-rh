"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Check, ChevronLeft, ChevronRight, Loader2, Search, Undo2, UserCheck, UserPlus } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import {
  createCheckIn,
  deleteCheckIn,
  getCheckIns,
  getGymMembers,
  type GymCheckIn,
  type GymMember,
  type MemberFilter,
  type PaginationInfo,
} from "@/lib/api"
import { AcademiaPageHeader } from "@/components/academia/academia-page-header"
import { MemberStatusBadge, ToneText } from "@/components/academia/member-status-badge"
import { NOTIFICATIONS_CHANGED_EVENT } from "@/components/academia/notification-bell"
import { ACCESS_METHOD_LABEL, effectiveStatus, formatTimeBR, lastCheckInLabel, planLabel } from "@/lib/academia/format"
import { formatCpf } from "@/lib/schemas/client"
import { cn } from "@/lib/utils"

const DEBOUNCE_MS = 300
const PAGE_SIZE = 30

const STATUS_FILTERS: { value: MemberFilter; label: string }[] = [
  { value: "ACTIVE", label: "Ativos" },
  { value: "ALL", label: "Todos" },
  { value: "AT_RISK", label: "Em risco" },
  { value: "INACTIVE", label: "Inativos" },
]

export default function CheckInPage() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<MemberFilter>("ACTIVE")
  const [page, setPage] = useState(1)

  const [members, setMembers] = useState<GymMember[]>([])
  const [pagination, setPagination] = useState<PaginationInfo | null>(null)
  const [loadingMembers, setLoadingMembers] = useState(true)

  const [registeringId, setRegisteringId] = useState<string | null>(null)
  const [justRegistered, setJustRegistered] = useState<string | null>(null)
  const [today, setToday] = useState<GymCheckIn[]>([])
  const [loadingToday, setLoadingToday] = useState(true)

  const loadToday = useCallback(async () => {
    try {
      const res = await getCheckIns()
      setToday(res.checkIns)
    } catch {
      /* mantém lista atual */
    } finally {
      setLoadingToday(false)
    }
  }, [])

  const loadMembers = useCallback(async () => {
    try {
      setLoadingMembers(true)
      const res = await getGymMembers({ status, search: query, page, limit: PAGE_SIZE })
      setMembers(res.members)
      setPagination(res.pagination)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar alunos")
      setMembers([])
      setPagination(null)
    } finally {
      setLoadingMembers(false)
    }
  }, [status, query, page])

  useEffect(() => {
    void loadToday()
    inputRef.current?.focus()
  }, [loadToday])

  useEffect(() => {
    void loadMembers()
  }, [loadMembers])

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(searchTerm.trim())
      setPage(1)
    }, DEBOUNCE_MS)
    return () => clearTimeout(t)
  }, [searchTerm])

  const register = async (member: GymMember) => {
    try {
      setRegisteringId(member.id)
      const res = await createCheckIn(member.id)
      if (res.alreadyCheckedIn) {
        toast.info(`${member.name} já tinha presença registrada há pouco.`)
      } else if (res.reactivated) {
        toast.success(`${member.name} voltou! Presença registrada e aluno reativado.`)
        window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
      } else {
        toast.success(`Presença de ${member.name} registrada.`)
      }
      if (res.member.daysToPlanExpiry !== null && res.member.daysToPlanExpiry < 0) {
        toast.warning(`Atenção: o plano de ${member.name} está vencido.`)
      }
      setJustRegistered(member.id)
      setTimeout(() => setJustRegistered(null), 2500)
      setMembers((prev) => prev.map((m) => (m.id === res.member.id ? res.member : m)))
      inputRef.current?.focus()
      void loadToday()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível registrar a presença")
    } finally {
      setRegisteringId(null)
    }
  }

  const undo = async (c: GymCheckIn) => {
    try {
      await deleteCheckIn(c.id)
      toast.success("Presença removida")
      void loadToday()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao remover")
    }
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && members.length === 1 && !registeringId && !loadingMembers) {
      e.preventDefault()
      void register(members[0]!)
    }
  }

  const changeStatus = (s: MemberFilter) => {
    setStatus(s)
    setPage(1)
  }

  const total = pagination?.total ?? 0

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <AcademiaPageHeader
          title="Registrar presença"
          subtitle="Lista de alunos para toque rápido na recepção. Use a busca para filtrar por nome, CPF, telefone ou senha da catraca."
        />

        <div className="grid gap-5 lg:grid-cols-5">
          <div className="space-y-2.5 lg:col-span-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={inputRef}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Filtrar alunos..."
                className="h-11 rounded-lg pl-9 text-base shadow-sm"
                autoComplete="off"
                aria-label="Filtrar alunos"
              />
              {loadingMembers && searchTerm !== query && (
                <Loader2 className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted-foreground" />
              )}
            </div>

            <div className="-mx-1 flex flex-wrap gap-2 px-1">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => changeStatus(f.value)}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors sm:text-sm",
                    status === f.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background hover:bg-muted"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {!loadingMembers && total > 0 && (
              <p className="text-xs text-muted-foreground">
                {total} aluno{total === 1 ? "" : "s"}
                {query ? ` para “${query}”` : ""}
                {pagination && pagination.totalPages > 1
                  ? ` · página ${pagination.page} de ${pagination.totalPages}`
                  : ""}
              </p>
            )}

            {loadingMembers ? (
              <div>
                <TableSkeleton rows={8} columns={1} />
              </div>
            ) : members.length === 0 ? (
              <Card className="rounded-xl">
                <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    {query ? `Nenhum aluno para “${query}”.` : "Nenhum aluno neste filtro."}
                  </p>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/academia/alunos?novo=1">
                      <UserPlus className="mr-2 h-4 w-4" /> Cadastrar novo aluno
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
                  {members.map((m) => {
                    const st = effectiveStatus(m)
                    const plan = planLabel(m)
                    const inactive = st === "INACTIVE"
                    const metaParts = [
                      m.cpf ? formatCpf(m.cpf) : null,
                      lastCheckInLabel(m),
                      m.planName ?? null,
                      plan.text,
                    ].filter(Boolean)
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex items-center gap-2 border-b px-2.5 py-1.5 last:border-b-0 sm:gap-3 sm:px-3 sm:py-2",
                          justRegistered === m.id && "bg-emerald-50"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <Link
                              href={`/academia/alunos/${m.id}`}
                              className="truncate text-sm font-semibold leading-tight hover:underline"
                            >
                              {m.name}
                            </Link>
                            <MemberStatusBadge status={st} className="hidden shrink-0 px-2 py-0 text-[10px] sm:inline-flex" />
                          </div>
                          <p className="truncate text-[11px] leading-snug text-muted-foreground sm:text-xs">
                            <MemberStatusBadge status={st} className="mr-1.5 inline-flex shrink-0 px-1.5 py-0 text-[10px] sm:hidden" />
                            {metaParts.map((part, i) => (
                              <span key={i}>
                                {i > 0 ? " · " : ""}
                                {i === metaParts.length - 1 ? (
                                  <ToneText tone={plan.tone}>{part}</ToneText>
                                ) : (
                                  part
                                )}
                              </span>
                            ))}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          className="h-8 shrink-0 px-2.5 text-xs sm:h-8 sm:px-3"
                          title={inactive ? "Registrar presença e reativar aluno" : "Registrar presença"}
                          onClick={() => register(m)}
                          disabled={registeringId !== null}
                        >
                          {registeringId === m.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin sm:mr-1" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5 sm:mr-1" />
                          )}
                          <span className="hidden sm:inline">{inactive ? "Reativar" : "Registrar"}</span>
                          <span className="sm:hidden">{inactive ? "Reat." : "OK"}</span>
                        </Button>
                      </div>
                    )
                  })}
                </div>

                {pagination && pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!pagination.hasPrev}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="mr-1 h-4 w-4" /> Anterior
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Página {pagination.page} de {pagination.totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!pagination.hasNext}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Próxima <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            )}

            <p className="px-1 text-xs text-muted-foreground">
              Dica: com um único aluno na lista, pressione{" "}
              <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs">Enter</kbd> para registrar.
            </p>
          </div>

          <Card className="rounded-2xl shadow-sm lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Check className="h-5 w-5 text-emerald-600" /> Presenças de hoje
              </CardTitle>
              <CardDescription>
                {today.filter((c) => c.result === "GRANTED" && c.direction === "IN").length} presença(s)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingToday ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Carregando...</p>
              ) : today.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Ninguém registrou presença ainda hoje.</p>
              ) : (
                <ul className="max-h-[60vh] divide-y overflow-y-auto">
                  {today.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 py-2.5">
                      <span className="w-12 shrink-0 font-mono text-sm text-muted-foreground">
                        {formatTimeBR(c.occurredAt)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {c.member?.name ?? "Não identificado"}
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          {ACCESS_METHOD_LABEL[c.method] ?? c.method}
                          {c.result === "DENIED" ? ` · negado${c.reason ? `: ${c.reason}` : ""}` : ""}
                        </span>
                      </span>
                      {c.method === "MANUAL" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                          title="Desfazer (registrado por engano)"
                          onClick={() => undo(c)}
                        >
                          <Undo2 className="h-4 w-4" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}