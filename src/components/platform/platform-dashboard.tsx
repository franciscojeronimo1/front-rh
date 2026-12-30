"use client"

import { useCallback, useEffect, useState } from "react"
import { Ban, Building2, ChevronLeft, ChevronRight, Dumbbell, Loader2, LogOut, Plus, RefreshCw, RotateCcw, Search, Send, ShieldCheck, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { cn } from "@/lib/utils"
import { ApiError } from "@/lib/api/http"
import {
  errorMessage,
  platformApi,
  type AccessStatus,
  type ClientFilter,
  type PlatformAdmin,
  type PlatformClient,
  type PlatformClientPage,
  type PlatformClientResult,
  type PlatformLog,
} from "@/lib/api/platform"
import { DeleteClientDialog } from "./delete-client-dialog"
import { NewClientDialog } from "./new-client-dialog"
import { ErrorAlert, Loading } from "./shared"

const STATUS: Record<AccessStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Ativo", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  PENDING: { label: "Convite pendente", className: "bg-amber-500/15 text-amber-800 dark:text-amber-400" },
  EXPIRED: { label: "Convite expirado", className: "bg-red-500/10 text-red-700 dark:text-red-400" },
  NOT_SENT: { label: "E-mail não enviado", className: "bg-red-500/10 text-red-700 dark:text-red-400" },
}
const DISABLED_STATUS = { label: "Desativado", className: "bg-muted text-muted-foreground" }

const ACTIONS: Record<string, string> = {
  ADMIN_SETUP_LINK: "Link de ativação gerado",
  ADMIN_ACTIVATED: "Acesso ao painel ativado",
  LOGIN: "Entrada no painel",
  LOGIN_LOCKED: "Acesso bloqueado por tentativas",
  LOGOUT: "Saída do painel",
  CLIENT_CREATED: "Cliente criado",
  CLIENT_DISABLED: "Cliente desativado",
  CLIENT_ENABLED: "Cliente reativado",
  CLIENT_DELETED: "Cliente excluído",
  INVITE_RESENT: "Convite reenviado",
  INVITE_EMAIL_FAILED: "Falha ao enviar convite",
  INVITE_ACCEPTED: "Convite aceito",
}

type Tab = ClientFilter | "audit"
const TABS: { id: Tab; label: string }[] = [
  { id: "active", label: "Clientes" },
  { id: "disabled", label: "Desativados" },
  { id: "audit", label: "Histórico" },
]

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
const dateOnly = (iso: string) => new Date(iso).toLocaleDateString("pt-BR")

function lastAccessLabel(iso: string | null) {
  if (!iso) return "Sem acesso registrado"
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOfDay(new Date()) - startOfDay(new Date(iso))) / 86_400_000)
  if (days <= 0) return "Último acesso hoje"
  if (days === 1) return "Último acesso ontem"
  return `Último acesso há ${days} dias`
}

function billingLabel(c: PlatformClient) {
  if (c.billing === "MANUAL") return "Cobrança manual"
  if (c.plan !== "PREMIUM") return "Stripe · Grátis"
  return c.subscriptionStatus === "ACTIVE" || c.subscriptionStatus === "TRIAL" ? "Stripe · Premium" : "Stripe · Inativa"
}

export function PlatformDashboard({ admin, onExit }: { admin: PlatformAdmin; onExit: (notice: string) => void }) {
  const [tab, setTab] = useState<Tab>("active")
  const [data, setData] = useState<PlatformClientPage | null>(null)
  const [logs, setLogs] = useState<PlatformLog[] | null>(null)
  const [error, setError] = useState("")
  const [version, setVersion] = useState(0)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [toDisable, setToDisable] = useState<PlatformClient | null>(null)
  const [toDelete, setToDelete] = useState<PlatformClient | null>(null)

  const reload = () => setVersion((v) => v + 1)

  const handleSessionError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.statusCode === 401) {
        onExit(err.message)
        return true
      }
      return false
    },
    [onExit]
  )

  // Espera a pessoa parar de digitar antes de buscar no servidor.
  useEffect(() => {
    const term = searchInput.trim()
    if (term === search) return
    const timer = setTimeout(() => {
      setSearch(term)
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput, search])

  useEffect(() => {
    let active = true
    const load =
      tab === "audit"
        ? platformApi.audit().then((result) => active && setLogs(result))
        : platformApi.clients(page, tab, search).then((result) => active && setData(result))
    load
      .then(() => active && setError(""))
      .catch((err) => {
        if (active && !handleSessionError(err)) setError(errorMessage(err))
      })
    return () => {
      active = false
    }
  }, [tab, page, search, version, handleSessionError])

  function notifyInvite({ client, emailSent }: PlatformClientResult, created: boolean) {
    if (emailSent) toast.success(`Convite enviado para ${client.owner?.email}.`)
    else toast.error(`${created ? "Cliente criado, mas o" : "O"} e-mail não foi enviado. Tente reenviar o convite.`, { duration: 8000 })
  }

  function openTab(next: Tab) {
    setError("")
    setTab(next)
    setPage(1)
  }

  function onCreated(result: PlatformClientResult) {
    notifyInvite(result, true)
    setSearchInput("")
    setSearch("")
    openTab("active")
    reload()
  }

  async function run(id: string, action: () => Promise<void>) {
    setBusyId(id)
    try {
      await action()
    } catch (err) {
      if (handleSessionError(err)) return
      toast.error(errorMessage(err))
    } finally {
      setBusyId(null)
    }
    reload()
  }

  const resend = (id: string) => run(id, async () => notifyInvite(await platformApi.resendInvite(id), false))

  const setDisabled = (client: PlatformClient, disabled: boolean) =>
    run(client.id, async () => {
      try {
        await platformApi.setDisabled(client.id, disabled)
        toast.success(`${client.name} foi ${disabled ? "desativado" : "reativado"}.`)
      } finally {
        setToDisable(null)
      }
    })

  async function logout() {
    await platformApi.logout().catch(() => undefined)
    onExit("")
  }

  function goToPage(next: number) {
    setPage(next)
    window.scrollTo({ top: 0 })
  }

  const summary = data?.summary
  const pagination = data?.pagination
  // Enquanto a outra aba carrega, não mostra os itens da anterior.
  const visible = data?.clients.filter((c) => Boolean(c.disabledAt) === (tab === "disabled"))

  return (
    <div className="min-h-dvh bg-muted/30">
      <header className="sticky top-0 z-20 border-b bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-2 px-4">
          <ShieldCheck className="size-5 shrink-0 text-primary" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-semibold">Plataforma CGS</p>
            <p className="truncate text-xs text-muted-foreground">{admin.email}</p>
          </div>
          <Button variant="ghost" onClick={logout}>
            <LogOut /> Sair
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 p-4 pb-16">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Clientes</h1>
            {summary && (
              <p className="text-sm text-muted-foreground">
                {summary.active} {summary.active === 1 ? "empresa ativa" : "empresas ativas"}
                {summary.pending > 0 && ` · ${summary.pending} aguardando primeiro acesso`}
              </p>
            )}
          </div>
          <Button className="h-11" onClick={() => setCreating(true)}>
            <Plus /> Novo cliente
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 rounded-lg bg-muted p-1 sm:max-w-md" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => openTab(t.id)}
                className={cn("h-9 flex-auto cursor-pointer truncate rounded-md px-1 text-xs font-medium sm:text-sm", tab === t.id ? "bg-background shadow-sm" : "text-muted-foreground")}
              >
                {t.label}
                {t.id === "disabled" && summary && summary.disabled > 0 && ` (${summary.disabled})`}
              </button>
            ))}
          </div>
          <Button variant="outline" size="icon-lg" className="ml-auto" aria-label="Atualizar" onClick={reload}>
            <RefreshCw />
          </Button>
        </div>

        <ErrorAlert message={error} />

        {tab !== "audit" ? (
          !visible || !pagination ? (
            !error && <Loading />
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="search" maxLength={100} aria-label="Buscar cliente" placeholder="Buscar por empresa, nome ou e-mail" className="h-11 bg-background pl-9" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
              </div>
              {visible.length === 0 && data.clients.length === 0 && (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  {tab === "disabled" && !search ? "Nenhum cliente desativado." : "Nenhum cliente encontrado."}
                </p>
              )}
              <ul className="space-y-3">
                {visible.map((c) => {
                  const Icon = c.businessType === "GYM" ? Dumbbell : Building2
                  const status = c.disabledAt ? DISABLED_STATUS : STATUS[c.accessStatus]
                  const busy = busyId === c.id
                  return (
                    <li key={c.id} className="rounded-xl border bg-card p-4 shadow-xs">
                      <div className="flex items-start gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Icon className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <h2 className="break-words font-semibold">{c.name}</h2>
                            <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", status.className)}>{status.label}</span>
                          </div>
                          <p className="mt-1 break-words text-sm text-muted-foreground">
                            {c.owner ? `${c.owner.name} · ${c.owner.email}` : "Sem responsável"}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {c.businessType === "GYM" ? "Academia" : "Padrão"} · {billingLabel(c)} · {c.usersCount}{" "}
                            {c.usersCount === 1 ? "usuário" : "usuários"} · desde {dateOnly(c.createdAt)}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground" title={c.lastAccessAt ? dateTime(c.lastAccessAt) : undefined}>
                            {lastAccessLabel(c.lastAccessAt)}
                            {c.disabledAt && ` · Desativado em ${dateOnly(c.disabledAt)}`}
                          </p>
                          {!c.disabledAt && c.accessStatus === "PENDING" && c.inviteExpiresAt && (
                            <p className="mt-1 text-xs text-muted-foreground">Convite válido até {dateTime(c.inviteExpiresAt)}</p>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 sm:pl-13">
                        {c.disabledAt ? (
                          <>
                            <Button variant="outline" className="h-10 flex-1 sm:flex-none" disabled={busyId !== null} onClick={() => setDisabled(c, false)}>
                              {busy ? <Loader2 className="animate-spin" /> : <RotateCcw />}
                              Reativar
                            </Button>
                            <Button variant="outline" className="h-10 flex-1 text-destructive hover:text-destructive sm:flex-none" disabled={busyId !== null} onClick={() => setToDelete(c)}>
                              <Trash2 /> Excluir
                            </Button>
                          </>
                        ) : (
                          <>
                            {c.accessStatus !== "ACTIVE" && (
                              <Button variant="outline" className="h-10 flex-1 sm:flex-none" disabled={busyId !== null} onClick={() => resend(c.id)}>
                                {busy ? <Loader2 className="animate-spin" /> : <Send />}
                                Reenviar convite
                              </Button>
                            )}
                            <Button variant="ghost" className="ml-auto h-10 text-muted-foreground" disabled={busyId !== null} onClick={() => setToDisable(c)} aria-label={`Desativar ${c.name}`}>
                              <Ban /> Desativar
                            </Button>
                          </>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
              {pagination.totalPages > 1 && (
                <nav className="flex items-center justify-between gap-2" aria-label="Paginação">
                  <Button variant="outline" className="h-10" disabled={pagination.page <= 1} onClick={() => goToPage(pagination.page - 1)}>
                    <ChevronLeft /> Anterior
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {pagination.page} de {pagination.totalPages}
                  </span>
                  <Button variant="outline" className="h-10" disabled={pagination.page >= pagination.totalPages} onClick={() => goToPage(pagination.page + 1)}>
                    Próxima <ChevronRight />
                  </Button>
                </nav>
              )}
            </>
          )
        ) : !logs ? (
          !error && <Loading />
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {logs.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">Nada registrado ainda.</li>}
            {logs.map((log) => (
              <li key={log.id} className="space-y-0.5 p-4 text-sm">
                <div className="flex flex-wrap justify-between gap-x-3">
                  <span className="font-medium">{ACTIONS[log.action] ?? log.action}</span>
                  <time className="text-xs text-muted-foreground" dateTime={log.createdAt}>{dateTime(log.createdAt)}</time>
                </div>
                {(log.organizationName || log.detail) && (
                  <p className="break-words">{[log.organizationName, log.detail].filter(Boolean).join(" · ")}</p>
                )}
                <p className="break-all text-xs text-muted-foreground">{log.adminEmail}</p>
              </li>
            ))}
          </ul>
        )}
      </main>

      <NewClientDialog open={creating} onOpenChange={setCreating} onCreated={onCreated} onSessionError={handleSessionError} />

      <ConfirmDialog
        open={toDisable !== null}
        onOpenChange={(open) => !open && setToDisable(null)}
        title={`Desativar ${toDisable?.name ?? ""}?`}
        description="Todos os usuários desta empresa perdem o acesso agora. Os dados ficam guardados e você pode reativar quando quiser."
        confirmLabel="Desativar"
        destructive
        loading={busyId !== null}
        onConfirm={() => (toDisable ? setDisabled(toDisable, true) : undefined)}
      >
        {toDisable?.hasLiveStripe && (
          <p className="rounded-md bg-amber-500/15 p-3 text-sm">
            Este cliente tem assinatura no Stripe. Desativar não cancela a cobrança.
          </p>
        )}
      </ConfirmDialog>

      {toDelete && (
        <DeleteClientDialog
          client={toDelete}
          onClose={() => setToDelete(null)}
          onSessionError={handleSessionError}
          onDeleted={() => {
            toast.success(`${toDelete.name} foi excluído.`)
            setToDelete(null)
            reload()
          }}
        />
      )}
    </div>
  )
}
