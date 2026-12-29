"use client"

import { useCallback, useEffect, useState } from "react"
import { Building2, Dumbbell, Loader2, LogOut, Plus, RefreshCw, Search, Send, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { ApiError } from "@/lib/api/http"
import {
  errorMessage,
  platformApi,
  type AccessStatus,
  type PlatformAdmin,
  type PlatformClient,
  type PlatformClientResult,
  type PlatformLog,
} from "@/lib/api/platform"
import { NewClientDialog } from "./new-client-dialog"
import { ErrorAlert, Loading } from "./shared"

const STATUS: Record<AccessStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Ativo", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  PENDING: { label: "Convite pendente", className: "bg-amber-500/15 text-amber-800 dark:text-amber-400" },
  EXPIRED: { label: "Convite expirado", className: "bg-red-500/10 text-red-700 dark:text-red-400" },
  NOT_SENT: { label: "E-mail não enviado", className: "bg-red-500/10 text-red-700 dark:text-red-400" },
}

const ACTIONS: Record<string, string> = {
  ADMIN_SETUP_LINK: "Link de ativação gerado",
  ADMIN_ACTIVATED: "Acesso ao painel ativado",
  LOGIN: "Entrada no painel",
  LOGIN_LOCKED: "Acesso bloqueado por tentativas",
  LOGOUT: "Saída do painel",
  CLIENT_CREATED: "Cliente criado",
  INVITE_RESENT: "Convite reenviado",
  INVITE_EMAIL_FAILED: "Falha ao enviar convite",
  INVITE_ACCEPTED: "Convite aceito",
}

const dateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })

function billingLabel(c: PlatformClient) {
  if (c.billing === "MANUAL") return "Cobrança manual"
  if (c.plan !== "PREMIUM") return "Stripe · Grátis"
  return c.subscriptionStatus === "ACTIVE" || c.subscriptionStatus === "TRIAL" ? "Stripe · Premium" : "Stripe · Inativa"
}

export function PlatformDashboard({ admin, onExit }: { admin: PlatformAdmin; onExit: (notice: string) => void }) {
  const [tab, setTab] = useState<"clients" | "audit">("clients")
  const [clients, setClients] = useState<PlatformClient[] | null>(null)
  const [logs, setLogs] = useState<PlatformLog[] | null>(null)
  const [error, setError] = useState("")
  const [version, setVersion] = useState(0)
  const [search, setSearch] = useState("")
  const [creating, setCreating] = useState(false)
  const [resending, setResending] = useState<string | null>(null)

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

  useEffect(() => {
    let active = true
    const load =
      tab === "clients"
        ? platformApi.clients().then((data) => active && setClients(data))
        : platformApi.audit().then((data) => active && setLogs(data))
    load
      .then(() => active && setError(""))
      .catch((err) => {
        if (active && !handleSessionError(err)) setError(errorMessage(err))
      })
    return () => {
      active = false
    }
  }, [tab, version, handleSessionError])

  function applyResult({ client, emailSent }: PlatformClientResult, created: boolean) {
    setClients((list) => [client, ...(list ?? []).filter((c) => c.id !== client.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
    if (emailSent) toast.success(`Convite enviado para ${client.owner?.email}.`)
    else toast.error(`${created ? "Cliente criado, mas o" : "O"} e-mail não foi enviado. Tente reenviar o convite.`, { duration: 8000 })
  }

  async function resend(id: string) {
    setResending(id)
    try {
      applyResult(await platformApi.resendInvite(id), false)
    } catch (err) {
      if (!handleSessionError(err)) {
        toast.error(errorMessage(err))
        setVersion((v) => v + 1)
      }
    } finally {
      setResending(null)
    }
  }

  async function logout() {
    await platformApi.logout().catch(() => undefined)
    onExit("")
  }

  const term = search.trim().toLowerCase()
  const visible = clients?.filter((c) => [c.name, c.owner?.name, c.owner?.email].some((v) => v?.toLowerCase().includes(term)) || !term)
  const pending = clients?.filter((c) => c.accessStatus !== "ACTIVE").length ?? 0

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
            {clients && (
              <p className="text-sm text-muted-foreground">
                {clients.length} {clients.length === 1 ? "empresa" : "empresas"}
                {pending > 0 && ` · ${pending} aguardando primeiro acesso`}
              </p>
            )}
          </div>
          <Button className="h-11" onClick={() => setCreating(true)}>
            <Plus /> Novo cliente
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="grid flex-1 grid-cols-2 rounded-lg bg-muted p-1 sm:max-w-xs" role="tablist">
            {(["clients", "audit"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => {
                  setError("")
                  setTab(t)
                }}
                className={cn("h-9 cursor-pointer rounded-md text-sm font-medium", tab === t ? "bg-background shadow-sm" : "text-muted-foreground")}
              >
                {t === "clients" ? "Clientes" : "Histórico"}
              </button>
            ))}
          </div>
          <Button variant="outline" size="icon-lg" className="ml-auto" aria-label="Atualizar" onClick={() => setVersion((v) => v + 1)}>
            <RefreshCw />
          </Button>
        </div>

        <ErrorAlert message={error} />

        {tab === "clients" ? (
          !visible ? (
            !error && <Loading />
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="search" aria-label="Buscar cliente" placeholder="Buscar por empresa, nome ou e-mail" className="h-11 bg-background pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              {visible.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Nenhum cliente encontrado.</p>}
              <ul className="space-y-3">
                {visible.map((c) => {
                  const Icon = c.businessType === "GYM" ? Dumbbell : Building2
                  return (
                    <li key={c.id} className="rounded-xl border bg-card p-4 shadow-xs">
                      <div className="flex items-start gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Icon className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <h2 className="break-words font-semibold">{c.name}</h2>
                            <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS[c.accessStatus].className)}>
                              {STATUS[c.accessStatus].label}
                            </span>
                          </div>
                          <p className="mt-1 break-words text-sm text-muted-foreground">
                            {c.owner ? `${c.owner.name} · ${c.owner.email}` : "Sem responsável"}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {c.businessType === "GYM" ? "Academia" : "Padrão"} · {billingLabel(c)} · {c.usersCount}{" "}
                            {c.usersCount === 1 ? "usuário" : "usuários"} · desde {new Date(c.createdAt).toLocaleDateString("pt-BR")}
                          </p>
                          {c.accessStatus === "PENDING" && c.inviteExpiresAt && (
                            <p className="mt-1 text-xs text-muted-foreground">Convite válido até {dateTime(c.inviteExpiresAt)}</p>
                          )}
                        </div>
                      </div>
                      {c.accessStatus !== "ACTIVE" && (
                        <Button variant="outline" className="mt-3 h-10 w-full sm:ml-13 sm:w-auto" disabled={resending !== null} onClick={() => resend(c.id)}>
                          {resending === c.id ? <Loader2 className="animate-spin" /> : <Send />}
                          Reenviar convite
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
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

      <NewClientDialog open={creating} onOpenChange={setCreating} onCreated={(r) => applyResult(r, true)} onSessionError={handleSessionError} />
    </div>
  )
}
