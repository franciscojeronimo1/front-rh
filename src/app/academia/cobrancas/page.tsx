"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { CheckCircle2, Loader2, MessageCircle, RefreshCw, Settings2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { AcademiaPageHeader } from "@/components/academia/academia-page-header"
import { BILLING_SETTINGS_HREF } from "@/components/academia/billing-settings-card"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import { formatDateBR, formatMoney, formatTimeBR, whatsappTextLink } from "@/lib/academia/format"
import {
  chargeGymPix,
  getBillingQueue,
  getGymPixStatus,
  markBilling,
  setBillingExcluded,
  undoBilling,
  type BillingItem,
  type BillingQueue,
  type GymPixCharge,
} from "@/lib/api"

/** O Pix vai sempre depois do texto, para um modelo personalizado nunca ficar sem o código. */
function withPixCode(message: string, charge: GymPixCharge) {
  const exp = charge.pix?.expiresAt
  const validity = exp ? ` (válido até ${formatDateBR(exp)} às ${formatTimeBR(exp)})` : ""
  return `${message}\n\nPara pagar, copie o código Pix abaixo e cole no app do banco${validity}:\n\n${charge.pix?.qrCode ?? ""}`
}

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)
const hasPhone = (phone: string | null) => (phone ?? "").replace(/\D/g, "").length >= 10

function dueLabel(offset: number) {
  if (offset === 0) return "Vence hoje"
  const n = Math.abs(offset)
  const days = `${n} dia${n === 1 ? "" : "s"}`
  return offset > 0 ? `Venceu há ${days}` : `Vence em ${days}`
}

export default function CobrancasPage() {
  const isAdmin = useIsAdmin()
  const [data, setData] = useState<BillingQueue | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [pixLinks, setPixLinks] = useState<Record<string, string>>({})
  const [pixFailed, setPixFailed] = useState<Record<string, string>>({})
  const [excluding, setExcluding] = useState<BillingItem["member"] | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      setData(await getBillingQueue())
      setPixLinks({})
      setPixFailed({})
    } catch (err) {
      setError(errorText(err, "Erro ao carregar a fila"))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isAdmin) return
    const t = setTimeout(() => void load(), 0)
    return () => clearTimeout(t)
  }, [isAdmin, load])

  const remove = (key: string) => setData((d) => (d ? { ...d, items: d.items.filter((i) => i.key !== key) } : d))

  const handle = async (item: BillingItem, outcome: "SENT" | "SKIPPED") => {
    setBusy(item.key)
    try {
      await markBilling(item, outcome)
      remove(item.key)
      toast.success(outcome === "SENT" ? `${item.member.name}: marcado como enviado` : `${item.member.name}: lembrete pulado`, {
        duration: 8000,
        action: {
          label: "Desfazer",
          onClick: () => {
            undoBilling(item)
              .then(load)
              .catch((err) => toast.error(errorText(err, "Erro ao desfazer")))
          },
        },
      })
    } catch (err) {
      toast.error(errorText(err, "Não foi possível atualizar a fila"))
    } finally {
      setBusy(null)
    }
  }

  const sendWithPix = async (item: BillingItem) => {
    if (!item.paymentId) return
    // A aba precisa abrir ainda no clique, senão o navegador bloqueia.
    const tab = window.open("", "_blank")
    if (tab) {
      tab.opener = null
      tab.document.title = "Gerando Pix..."
      tab.document.body.textContent = "Gerando Pix..."
    }
    setBusy(item.key)
    setPixFailed((f) => ({ ...f, [item.key]: "" }))
    try {
      const charge = await chargeGymPix(item.paymentId)
      if (charge.paymentStatus !== "PENDING") {
        tab?.close()
        remove(item.key)
        toast.success(`${item.member.name}: mensalidade já quitada`)
        return
      }
      if (!charge.pix?.qrCode) throw new Error("O Mercado Pago não devolveu o código Pix")
      const link = whatsappTextLink(item.member.phone, withPixCode(item.message, charge))
      if (tab && !tab.closed) {
        tab.location.href = link
        await handle(item, "SENT")
      } else {
        setPixLinks((l) => ({ ...l, [item.key]: link }))
      }
    } catch (err) {
      tab?.close()
      // A mensalidade pode ter sido paga enquanto a tela estava aberta.
      const status = await getGymPixStatus(item.paymentId).catch(() => null)
      if (status && status.paymentStatus !== "PENDING") {
        remove(item.key)
        toast.message(`${item.member.name}: esta mensalidade não está mais pendente`)
        return
      }
      setPixFailed((f) => ({ ...f, [item.key]: errorText(err, "Não foi possível gerar o Pix") }))
    } finally {
      setBusy(null)
    }
  }

  const exclude = async () => {
    if (!excluding) return
    setBusy(excluding.id)
    try {
      await setBillingExcluded(excluding.id, true)
      toast.success(`${excluding.name} saiu da fila de cobrança`)
      setExcluding(null)
      await load()
    } catch (err) {
      toast.error(errorText(err, "Erro ao tirar o aluno da fila"))
    } finally {
      setBusy(null)
    }
  }

  const include = async (memberId: string) => {
    setBusy(memberId)
    try {
      await setBillingExcluded(memberId, false)
      await load()
    } catch (err) {
      toast.error(errorText(err, "Erro ao devolver o aluno à fila"))
    } finally {
      setBusy(null)
    }
  }

  const enabled = !!data?.settings.enabled
  const withPix = !!data?.settings.includePix && data.pixEnabled

  return (
    <div className={academiaDashboardLayout.page}>
      <div className={`${academiaDashboardLayout.container} max-w-3xl`}>
        <AcademiaPageHeader
          title="Cobranças"
          subtitle="Lembretes de hoje prontos para enviar no WhatsApp."
          actions={
            isAdmin ? (
              <div className="flex gap-2">
                {enabled && (
                  <Button variant="outline" onClick={() => void load()} disabled={loading}>
                    <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar
                  </Button>
                )}
                <Button asChild variant="outline">
                  <Link href={BILLING_SETTINGS_HREF}>
                    <Settings2 className="mr-2 h-4 w-4" /> Configurar
                  </Link>
                </Button>
              </div>
            ) : undefined
          }
        />

        {!isAdmin ? (
          <Alert>
            <AlertDescription>Somente administradores acessam a fila de cobrança.</AlertDescription>
          </Alert>
        ) : error ? (
          <Alert variant="destructive">
            <AlertDescription className="space-y-2">
              <p>{error}</p>
              <Button size="sm" variant="outline" onClick={() => void load()}>
                Tentar de novo
              </Button>
            </AlertDescription>
          </Alert>
        ) : !data ? (
          <Skeleton className="h-48 rounded-2xl" />
        ) : (
          <>
            {!enabled && (
              <Card className={academiaDashboardLayout.card}>
                <CardContent className="space-y-3 py-8 text-center">
                  <p className="font-medium">A fila de cobrança está desligada</p>
                  <p className="text-sm text-muted-foreground">
                    Ative em Regras automáticas para receber aqui os lembretes do dia.
                  </p>
                  <Button asChild>
                    <Link href={BILLING_SETTINGS_HREF}>Ir para Regras automáticas</Link>
                  </Button>
                </CardContent>
              </Card>
            )}

            {enabled && data.settings.includePix && !data.pixEnabled && (
              <Alert>
                <AlertDescription>
                  O Mercado Pago não está conectado, então as mensagens vão só com o lembrete.
                </AlertDescription>
              </Alert>
            )}

            {enabled && data.items.length === 0 && (
              <Card className={academiaDashboardLayout.card}>
                <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
                  <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                  <p className="font-medium">Nenhum lembrete pendente</p>
                </CardContent>
              </Card>
            )}

            {data.items.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {data.items.length} {data.items.length === 1 ? "lembrete" : "lembretes"} para enviar
              </p>
            )}

            <ul className="space-y-3">
              {data.items.map((item) => {
                const working = busy === item.key
                const failure = pixFailed[item.key]
                const directLink =
                  pixLinks[item.key] ??
                  (withPix && item.paymentId ? null : whatsappTextLink(item.member.phone, item.message))
                return (
                  <li key={item.key}>
                    <Card className={`${academiaDashboardLayout.card} py-0`}>
                      <CardContent className="space-y-3 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link href={`/academia/alunos/${item.member.id}`} className="break-words font-semibold hover:underline">
                              {item.member.name}
                            </Link>
                            <p className="text-sm text-muted-foreground">
                              {item.kind === "PAYMENT"
                                ? `Mensalidade de ${formatMoney(item.amount ?? 0)}`
                                : `Renovação${item.planName ? ` · ${item.planName}` : ""}`}{" "}
                              · {formatDateBR(item.dueDate)}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              item.offset > 0 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {dueLabel(item.offset)}
                          </span>
                        </div>

                        {failure && (
                          <p className="text-sm text-red-600">
                            {failure.replace(/\.$/, "")}.{" "}
                            <a
                              className="font-medium underline"
                              href={whatsappTextLink(item.member.phone, item.message)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => void handle(item, "SENT")}
                            >
                              Enviar sem Pix
                            </a>
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {!hasPhone(item.member.phone) ? (
                            <Button asChild variant="outline" size="sm">
                              <Link href={`/academia/alunos/${item.member.id}`}>Cadastrar telefone</Link>
                            </Button>
                          ) : directLink ? (
                            <Button asChild size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700">
                              <a href={directLink} target="_blank" rel="noopener noreferrer" onClick={() => void handle(item, "SENT")}>
                                <MessageCircle className="mr-1.5 h-4 w-4" />
                                {pixLinks[item.key] ? "Pix pronto: abrir WhatsApp" : "Enviar no WhatsApp"}
                              </a>
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              className="bg-emerald-600 text-white hover:bg-emerald-700"
                              disabled={working}
                              onClick={() => void sendWithPix(item)}
                            >
                              {working ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <MessageCircle className="mr-1.5 h-4 w-4" />}
                              {failure ? "Tentar Pix de novo" : "Enviar com Pix"}
                            </Button>
                          )}
                          <Button variant="outline" size="sm" disabled={working} onClick={() => void handle(item, "SKIPPED")}>
                            Pular
                          </Button>
                          <Button variant="ghost" size="sm" disabled={working} onClick={() => setExcluding(item.member)}>
                            Não cobrar mais
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                )
              })}
            </ul>

            {data.excluded.length > 0 && (
              <Card className={academiaDashboardLayout.card}>
                <CardHeader>
                  <CardTitle className="text-base">Fora da fila</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="divide-y">
                    {data.excluded.map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                        <span className="min-w-0 break-words">{m.name}</span>
                        <Button variant="outline" size="sm" disabled={busy === m.id} onClick={() => void include(m.id)}>
                          Voltar para a fila
                        </Button>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!excluding}
        onOpenChange={(open) => !open && setExcluding(null)}
        title={`Tirar ${excluding?.name ?? "aluno"} da fila?`}
        description="Esse aluno deixa de aparecer nos lembretes. As mensalidades continuam como estão, e você pode desfazer depois."
        confirmLabel="Tirar da fila"
        onConfirm={exclude}
        loading={!!excluding && busy === excluding.id}
      />
    </div>
  )
}
