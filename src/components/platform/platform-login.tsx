"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/password-input"
import { errorMessage, platformApi, type PlatformAdmin } from "@/lib/api/platform"
import { AccessScreen, CodeInput, ErrorAlert } from "./shared"

export function PlatformLogin({ notice, onLogin }: { notice: string; onLogin: (admin: PlatformAdmin) => void }) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const [error, setError] = useState(notice)
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      onLogin(await platformApi.login(email, password, code))
    } catch (err) {
      setError(errorMessage(err))
      setCode("")
      setLoading(false)
    }
  }

  return (
    <AccessScreen subtitle="Painel da plataforma" title="Acesso restrito" description="A sessão dura 2 horas.">
      <form onSubmit={submit} className="space-y-4">
        <ErrorAlert message={error} />
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" autoComplete="username" autoCapitalize="none" required disabled={loading} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Senha</Label>
          <PasswordInput id="password" value={password} onChange={setPassword} required disabled={loading} autoComplete="current-password" />
        </div>
        <CodeInput value={code} onChange={setCode} disabled={loading} />
        <Button type="submit" className="h-11 w-full text-base font-semibold" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />}
          Entrar
        </Button>
      </form>
    </AccessScreen>
  )
}
