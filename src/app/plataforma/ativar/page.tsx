"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Copy, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/password-input"
import { AccessScreen, CodeInput, ErrorAlert, Loading } from "@/components/platform/shared"
import { errorMessage, platformApi, type PlatformSetup } from "@/lib/api/platform"

export default function AtivarPlataformaPage() {
  const router = useRouter()
  const [token, setToken] = useState("")
  const [setup, setSetup] = useState<PlatformSetup | null>(null)
  const [loadError, setLoadError] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    // O token vem depois do "#", então não é enviado ao servidor do site nem aparece em logs.
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token") ?? ""
    const load = value
      ? platformApi.startSetup(value)
      : Promise.reject(new Error("Abra o link gerado pelo comando platform:admin no terminal."))
    load
      .then((data) => {
        if (!active) return
        setToken(value)
        setSetup(data)
      })
      .catch((err) => active && setLoadError(errorMessage(err)))
    return () => {
      active = false
    }
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (password !== confirm) return setError("As senhas não conferem.")
    setSaving(true)
    try {
      await platformApi.finishSetup(token, password, code)
      router.replace("/plataforma")
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(setup?.secret ?? "")
      toast.success("Chave copiada.")
    } catch {
      toast.error("Não foi possível copiar. Selecione a chave e copie manualmente.")
    }
  }

  return (
    <AccessScreen subtitle="Painel da plataforma" title="Ativar acesso" description={setup?.email}>
      {loadError ? (
        <div className="space-y-5">
          <ErrorAlert message={loadError} />
          <Button asChild variant="outline" className="h-11 w-full">
            <Link href="/plataforma">Ir para o login do painel</Link>
          </Button>
        </div>
      ) : !setup ? (
        <Loading />
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <input type="email" autoComplete="username" value={setup.email} readOnly hidden />
          <section className="space-y-3">
            <h2 className="font-semibold">1. Crie uma senha forte</h2>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <PasswordInput id="password" value={password} onChange={setPassword} placeholder="Mínimo 12 caracteres" required minLength={12} disabled={saving} autoComplete="new-password" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirmar senha</Label>
              <PasswordInput id="confirm" value={confirm} onChange={setConfirm} required disabled={saving} autoComplete="new-password" />
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-semibold">2. Conecte o autenticador</h2>
            <p className="text-sm text-muted-foreground">
              Use o Google Authenticator, Microsoft Authenticator ou similar. Leia o QR code ou cadastre a chave.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element -- imagem gerada na hora, embutida na página */}
            <img src={setup.qrCode} alt="QR code para o aplicativo autenticador" width={192} height={192} className="mx-auto rounded-md bg-white" />
            <Button asChild variant="outline" className="h-11 w-full sm:hidden">
              <a href={setup.otpauthUri}>Abrir no autenticador</a>
            </Button>
            <div className="flex items-center gap-2 rounded-md bg-muted p-2">
              <code className="min-w-0 flex-1 select-all break-all text-xs">{setup.secret}</code>
              <Button type="button" variant="ghost" size="icon" onClick={copySecret} aria-label="Copiar chave">
                <Copy />
              </Button>
            </div>
            <CodeInput value={code} onChange={setCode} disabled={saving} />
          </section>

          <ErrorAlert message={error} />
          <Button type="submit" className="h-11 w-full text-base font-semibold" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            Ativar acesso
          </Button>
        </form>
      )}
    </AccessScreen>
  )
}
