"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { CheckCircle2, ExternalLink, Loader2, Unlink } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { ActiveToggle } from "@/components/ui/active-toggle"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  createTelegramLink,
  getGymSettings,
  unlinkTelegram,
  updateGymSettings,
  type GymSettings,
  type TelegramBotStatus,
  type TelegramLinkResponse,
} from "@/lib/api"

type AlertFlags = Pick<
  GymSettings,
  | "telegramDigestEnabled"
  | "telegramDigestHour"
  | "telegramAlertPixPaid"
  | "telegramAlertAccessDenied"
  | "telegramAlertPlanExpiring"
  | "telegramAlertAtRisk"
  | "telegramAlertExpense"
>

const DEFAULT_FLAGS: Required<AlertFlags> = {
  telegramDigestEnabled: true,
  telegramDigestHour: 8,
  telegramAlertPixPaid: true,
  telegramAlertAccessDenied: true,
  telegramAlertPlanExpiring: true,
  telegramAlertAtRisk: true,
  telegramAlertExpense: true,
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <ActiveToggle checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={title} />
    </div>
  )
}

export function TelegramAlertsCard() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [linking, setLinking] = useState(false)
  const [unlinking, setUnlinking] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState("")
  const [connected, setConnected] = useState(false)
  const [bot, setBot] = useState<TelegramBotStatus | null>(null)
  const [flags, setFlags] = useState<Required<AlertFlags>>(DEFAULT_FLAGS)
  const [link, setLink] = useState<TelegramLinkResponse | null>(null)

  const load = useCallback(async () => {
    try {
      setError("")
      const { settings, telegram } = await getGymSettings()
      setBot(telegram)
      setConnected(!!settings.telegramConnected)
      setFlags({
        telegramDigestEnabled: settings.telegramDigestEnabled ?? true,
        telegramDigestHour: settings.telegramDigestHour ?? 8,
        telegramAlertPixPaid: settings.telegramAlertPixPaid ?? true,
        telegramAlertAccessDenied: settings.telegramAlertAccessDenied ?? true,
        telegramAlertPlanExpiring: settings.telegramAlertPlanExpiring ?? true,
        telegramAlertAtRisk: settings.telegramAlertAtRisk ?? true,
        telegramAlertExpense: settings.telegramAlertExpense ?? true,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar Telegram")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(() => void load(), 0)
    return () => clearTimeout(t)
  }, [load])

  const setFlag = <K extends keyof Required<AlertFlags>>(key: K, value: Required<AlertFlags>[K]) =>
    setFlags((f) => ({ ...f, [key]: value }))

  const save = async () => {
    try {
      setSaving(true)
      await updateGymSettings(flags)
      toast.success("Preferências do Telegram salvas")
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar")
    } finally {
      setSaving(false)
    }
  }

  const connect = async () => {
    try {
      setLinking(true)
      const res = await createTelegramLink()
      setLink(res)
      window.open(res.deepLink, "_blank", "noopener,noreferrer")
      toast.message("Abra o Telegram e toque em Iniciar. Depois volte e atualize.")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível gerar o link")
    } finally {
      setLinking(false)
    }
  }

  const disconnect = async () => {
    try {
      setUnlinking(true)
      await unlinkTelegram()
      setLink(null)
      setConfirmOpen(false)
      toast.success("Telegram desconectado")
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao desconectar")
    } finally {
      setUnlinking(false)
    }
  }

  if (loading) {
    return <Skeleton className="h-64 rounded-2xl" />
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  const botReady = !!bot?.configured

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg">Alertas no Telegram</CardTitle>
        <CardDescription>
          Resumo diário e avisos em tempo real no seu celular. Sem custo de mensageria.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!botReady && (
          <Alert>
            <AlertDescription>
              O bot ainda não está configurado no servidor. Peça ao suporte para definir{" "}
              <span className="font-medium">TELEGRAM_BOT_TOKEN</span> e{" "}
              <span className="font-medium">TELEGRAM_BOT_USERNAME</span>.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/30 p-4">
          {connected ? (
            <>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Telegram conectado</p>
                <p className="text-xs text-muted-foreground">
                  {bot?.botUsername ? `@${bot.botUsername}` : "Bot vinculado a este chat"}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setConfirmOpen(true)}>
                <Unlink className="mr-2 h-4 w-4" />
                Desconectar
              </Button>
            </>
          ) : (
            <>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Vincular seu Telegram</p>
                <p className="text-xs text-muted-foreground">
                  1) Gere o link · 2) Abra o bot e toque em Iniciar · 3) Volte e clique em Já vinculei
                </p>
              </div>
              <Button onClick={connect} disabled={!botReady || linking} size="sm">
                {linking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}
                Conectar Telegram
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void load()} disabled={!botReady}>
                Já vinculei
              </Button>
            </>
          )}
        </div>

        {link && !connected && (
          <Alert>
            <AlertDescription className="space-y-2">
              <p>Link gerado (vale ~30 min). Se não abriu sozinho:</p>
              <a
                href={link.deepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-sm font-medium underline"
              >
                {link.deepLink}
              </a>
              <p className="text-xs text-muted-foreground">
                Ou no bot @{link.botUsername} envie: /start {link.code}
              </p>
            </AlertDescription>
          </Alert>
        )}

        <div className="divide-y">
          <ToggleRow
            title="Resumo diário"
            description="Uma mensagem por dia com pagamentos, check-ins, negadas e pendências."
            checked={flags.telegramDigestEnabled}
            onChange={(v) => setFlag("telegramDigestEnabled", v)}
          />
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm font-medium">Horário do resumo</p>
              <p className="text-xs text-muted-foreground">Horário de Brasília (0–23).</p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={23}
                value={flags.telegramDigestHour}
                onChange={(e) => setFlag("telegramDigestHour", Math.min(23, Math.max(0, parseInt(e.target.value, 10) || 0)))}
                className="w-20 text-center"
                disabled={!flags.telegramDigestEnabled}
              />
              <span className="text-sm text-muted-foreground">h</span>
            </div>
          </div>
          <ToggleRow
            title="Pix recebido"
            description="Avisa na hora quando uma mensalidade cair via Pix."
            checked={flags.telegramAlertPixPaid}
            onChange={(v) => setFlag("telegramAlertPixPaid", v)}
          />
          <ToggleRow
            title="Acesso negado"
            description="Catraca bloqueou aluno (inativo, atraso, plano vencido…)."
            checked={flags.telegramAlertAccessDenied}
            onChange={(v) => setFlag("telegramAlertAccessDenied", v)}
          />
          <ToggleRow
            title="Plano vencendo"
            description="Quando o sistema marcar plano perto do vencimento."
            checked={flags.telegramAlertPlanExpiring}
            onChange={(v) => setFlag("telegramAlertPlanExpiring", v)}
          />
          <ToggleRow
            title="Aluno em risco"
            description="Aluno sumiu e entrou na lista de risco."
            checked={flags.telegramAlertAtRisk}
            onChange={(v) => setFlag("telegramAlertAtRisk", v)}
          />
          <ToggleRow
            title="Despesas do dia"
            description="No resumo diário, lista despesas fixas previstas para o dia."
            checked={flags.telegramAlertExpense}
            onChange={(v) => setFlag("telegramAlertExpense", v)}
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Salvar preferências
          </Button>
        </div>
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Desconectar Telegram?"
        description="Os alertas param de chegar neste chat até você vincular de novo."
        confirmLabel="Desconectar"
        onConfirm={disconnect}
        loading={unlinking}
      />
    </Card>
  )
}
