"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Building2, CheckCircle2, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { PasswordInput } from "@/components/password-input"
import { AccessScreen, ErrorAlert, Loading } from "@/components/platform/shared"
import { errorMessage, inviteApi } from "@/lib/api/platform"
import { clearAuth } from "@/lib/auth"

type Invite = Awaited<ReturnType<typeof inviteApi.check>>

function InviteForm() {
  const token = useSearchParams().get("token") ?? ""
  const [invite, setInvite] = useState<Invite | null>(null)
  const [loadError, setLoadError] = useState(token ? "" : "Este link de convite está incompleto.")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!token) return
    let active = true
    inviteApi
      .check(token)
      .then((data) => active && setInvite(data))
      .catch((err) => active && setLoadError(errorMessage(err)))
    return () => {
      active = false
    }
  }, [token])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (password !== confirm) return setError("As senhas não conferem.")
    setSaving(true)
    try {
      await inviteApi.accept(token, password)
      // Encerra outra conta que estivesse aberta neste aparelho.
      clearAuth()
      setDone(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AccessScreen
      icon={Building2}
      subtitle="Primeiro acesso"
      title={invite && !done ? `Olá, ${invite.name.split(" ")[0]}!` : done ? "Tudo pronto" : "Convite"}
      description={invite && !done ? `Crie a senha para acessar ${invite.organizationName}.` : undefined}
    >
      {done ? (
        <div className="space-y-5">
          <Alert className="border-emerald-500/50 bg-emerald-500/10">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <AlertDescription>Senha criada. Entre com {invite?.email}.</AlertDescription>
          </Alert>
          <Button asChild className="h-11 w-full text-base font-semibold">
            <Link href="/login">Ir para o login</Link>
          </Button>
        </div>
      ) : loadError ? (
        <div className="space-y-5">
          <ErrorAlert message={loadError} />
          <Button asChild variant="outline" className="h-11 w-full">
            <Link href="/login">Ir para o login</Link>
          </Button>
        </div>
      ) : !invite ? (
        <Loading />
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <ErrorAlert message={error} />
          <p className="break-all rounded-md bg-muted px-3 py-2 text-sm">{invite.email}</p>
          <input type="email" autoComplete="username" value={invite.email} readOnly hidden />
          <div className="space-y-2">
            <Label htmlFor="password">Crie sua senha</Label>
            <PasswordInput id="password" value={password} onChange={setPassword} placeholder="Mínimo 8 caracteres" required minLength={8} disabled={saving} autoComplete="new-password" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirmar senha</Label>
            <PasswordInput id="confirm" value={confirm} onChange={setConfirm} placeholder="Digite a senha de novo" required disabled={saving} autoComplete="new-password" />
          </div>
          <Button type="submit" className="h-11 w-full text-base font-semibold" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            Criar senha
          </Button>
        </form>
      )}
    </AccessScreen>
  )
}

export default function ConvitePage() {
  return (
    <Suspense fallback={<Loading />}>
      <InviteForm />
    </Suspense>
  )
}
