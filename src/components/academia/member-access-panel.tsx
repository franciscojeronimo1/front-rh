"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { CreditCard, Fingerprint, KeyRound, Loader2, RefreshCw, ShieldOff } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  getMemberCredentials,
  requestFingerprintEnroll,
  rotateMemberAccessPassword,
  setCredentialActive,
  setMemberAccessPassword,
  upsertMemberCard,
  type MemberCredentialRow,
} from "@/lib/api/gym-access"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"

const TYPE_LABEL: Record<MemberCredentialRow["type"], string> = {
  PASSWORD: "Senha",
  CARD: "Cartão",
  FINGERPRINT: "Digital",
  FACE: "Facial",
}

export function MemberAccessPanel({ memberId, initialAccessCode }: { memberId: string; initialAccessCode?: string | null }) {
  const [credentials, setCredentials] = useState<MemberCredentialRow[]>([])
  const [enrollPending, setEnrollPending] = useState<{ id: string; createdAt: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [passwordDraft, setPasswordDraft] = useState(initialAccessCode ?? "")
  const [cardDraft, setCardDraft] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmOff, setConfirmOff] = useState<MemberCredentialRow | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await getMemberCredentials(memberId)
      setCredentials(res.credentials)
      setEnrollPending(res.enrollPending)
      const pw = res.credentials.find((c) => c.type === "PASSWORD" && c.active)
      if (pw?.identifier) setPasswordDraft(pw.identifier)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar acesso")
    } finally {
      setLoading(false)
    }
  }, [memberId])

  useEffect(() => {
    void load()
  }, [load])

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key)
    try {
      await fn()
      await load()
    } finally {
      setBusy(null)
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Carregando credenciais…</p>
  }

  return (
    <div className="space-y-4">
      <Card className={academiaDashboardLayout.card}>
        <CardHeader className="pb-2">
          <CardTitle className={academiaDashboardLayout.panelTitle}>Senha da catraca</CardTitle>
          <CardDescription className="text-slate-500">6 dígitos usados na Topdata Inner e leitores compatíveis.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1">
            <Label htmlFor="access-password">Senha</Label>
            <Input
              id="access-password"
              className="font-mono"
              value={passwordDraft}
              onChange={(e) => setPasswordDraft(e.target.value.replace(/\D/g, "").slice(0, 8))}
              inputMode="numeric"
            />
          </div>
          <Button
            variant="outline"
            className="rounded-xl"
            disabled={!!busy}
            onClick={() =>
              run("gen", async () => {
                const res = await rotateMemberAccessPassword(memberId)
                setPasswordDraft(res.accessCode)
                toast.success(`Nova senha: ${res.accessCode}`)
              })
            }
          >
            {busy === "gen" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Gerar nova
          </Button>
          <Button
            className="rounded-xl"
            disabled={!!busy || passwordDraft.length < 4}
            onClick={() =>
              run("save-pw", async () => {
                await setMemberAccessPassword(memberId, passwordDraft)
                toast.success("Senha salva")
              })
            }
          >
            {busy === "save-pw" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
            Salvar
          </Button>
        </CardContent>
      </Card>

      <Card className={academiaDashboardLayout.card}>
        <CardHeader className="pb-2">
          <CardTitle className={academiaDashboardLayout.panelTitle}>Cartão / RFID</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1">
            <Label htmlFor="card-number">Número</Label>
            <Input id="card-number" value={cardDraft} onChange={(e) => setCardDraft(e.target.value)} placeholder="Passe o cartão no leitor ou digite" />
          </div>
          <Button
            className="rounded-xl"
            disabled={!!busy || !cardDraft.trim()}
            onClick={() =>
              run("card", async () => {
                await upsertMemberCard(memberId, cardDraft.trim())
                setCardDraft("")
                toast.success("Cartão vinculado")
              })
            }
          >
            {busy === "card" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CreditCard className="mr-2 h-4 w-4" />}
            Vincular
          </Button>
        </CardContent>
      </Card>

      <Card className={academiaDashboardLayout.card}>
        <CardHeader className="pb-2">
          <CardTitle className={academiaDashboardLayout.panelTitle}>Digital</CardTitle>
          <CardDescription className="text-slate-500">
            {enrollPending
              ? "Aguardando o agente na academia concluir o cadastro no leitor."
              : "Solicite o cadastro; o programa local na recepção fará a captura."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            className="rounded-xl"
            disabled={!!busy || !!enrollPending}
            onClick={() =>
              run("fp", async () => {
                await requestFingerprintEnroll(memberId, { label: "Digital principal" })
                toast.success("Pedido enviado. Use o agente na catraca para cadastrar.")
              })
            }
          >
            {busy === "fp" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Fingerprint className="mr-2 h-4 w-4" />}
            Cadastrar digital
          </Button>
        </CardContent>
      </Card>

      {credentials.length > 0 && (
        <Card className={academiaDashboardLayout.card}>
          <CardHeader className="pb-2">
            <CardTitle className={academiaDashboardLayout.panelTitle}>Credenciais ativas</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-slate-100">
              {credentials.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-3 text-sm">
                  <span className="font-medium text-slate-800">{TYPE_LABEL[c.type]}</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-slate-600">{c.identifier ?? "—"}</span>
                  <span className={c.active ? "text-emerald-600" : "text-slate-400"}>{c.active ? "Ativa" : "Inativa"}</span>
                  {c.active && c.type !== "PASSWORD" && (
                    <Button variant="ghost" size="sm" onClick={() => setConfirmOff(c)}>
                      <ShieldOff className="h-4 w-4" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={!!confirmOff}
        onOpenChange={(o) => !o && setConfirmOff(null)}
        title="Desativar credencial?"
        description="O aluno não poderá usar esta credencial na catraca até reativar."
        confirmLabel="Desativar"
        onConfirm={async () => {
          if (!confirmOff) return
          await setCredentialActive(confirmOff.id, false)
          toast.success("Credencial desativada")
          setConfirmOff(null)
          await load()
        }}
      />
    </div>
  )
}