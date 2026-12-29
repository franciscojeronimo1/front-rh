"use client"

import { useState } from "react"
import { Building2, CreditCard, Dumbbell, HandCoins, Loader2, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { errorMessage, platformApi, type NewPlatformClient, type PlatformClientResult } from "@/lib/api/platform"
import { ErrorAlert } from "./shared"

const EMPTY: NewPlatformClient = { organizationName: "", ownerName: "", ownerEmail: "", businessType: "GYM", billing: "MANUAL" }

function Choice<T extends string>({
  legend,
  name,
  value,
  onChange,
  options,
}: {
  legend: string
  name: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; hint: string; icon: LucideIcon; disabled?: boolean }[]
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map(({ icon: Icon, ...o }) => (
          <label
            key={o.value}
            className={cn(
              "flex cursor-pointer flex-col gap-1 rounded-lg border-2 p-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              value === o.value ? "border-primary bg-primary/5" : "border-border",
              o.disabled && "cursor-not-allowed opacity-50"
            )}
          >
            <input type="radio" className="sr-only" name={name} checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} />
            <span className="flex items-center gap-2 font-semibold">
              <Icon className="size-4 shrink-0" />
              {o.label}
            </span>
            <span className="text-xs text-muted-foreground">{o.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function NewClientDialog({
  open,
  onOpenChange,
  onCreated,
  onSessionError,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (result: PlatformClientResult) => void
  onSessionError: (error: unknown) => boolean
}) {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const set = (patch: Partial<NewPlatformClient>) => setForm((f) => ({ ...f, ...patch }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSaving(true)
    try {
      const result = await platformApi.createClient(form)
      setForm(EMPTY)
      onCreated(result)
      onOpenChange(false)
    } catch (err) {
      if (!onSessionError(err)) setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo cliente</DialogTitle>
          <DialogDescription>O responsável recebe um e-mail para criar a própria senha. O link vale 72 horas.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="org">Nome da empresa</Label>
            <Input id="org" className="h-11" required minLength={2} maxLength={120} value={form.organizationName} onChange={(e) => set({ organizationName: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="owner">Nome do responsável</Label>
            <Input id="owner" className="h-11" required minLength={3} maxLength={120} value={form.ownerName} onChange={(e) => set({ ownerName: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="owner-email">E-mail do responsável</Label>
            <Input id="owner-email" type="email" autoCapitalize="none" autoComplete="off" className="h-11" required value={form.ownerEmail} onChange={(e) => set({ ownerEmail: e.target.value })} />
          </div>
          <Choice
            legend="Tipo de negócio"
            name="businessType"
            value={form.businessType}
            onChange={(businessType) => set(businessType === "GYM" ? { businessType, billing: "MANUAL" } : { businessType })}
            options={[
              { value: "GYM", label: "Academia", hint: "Alunos, planos e catraca", icon: Dumbbell },
              { value: "STANDARD", label: "Padrão", hint: "Clientes, carnês e estoque", icon: Building2 },
            ]}
          />
          <Choice
            legend="Cobrança"
            name="billing"
            value={form.billing}
            onChange={(billing) => set({ billing })}
            options={[
              { value: "MANUAL", label: "Manual", hint: "Você cobra por fora e tudo fica liberado", icon: HandCoins },
              {
                value: "STRIPE",
                label: "Stripe",
                hint: form.businessType === "GYM" ? "Indisponível para academias" : "Começa grátis e assina pelo sistema",
                icon: CreditCard,
                disabled: form.businessType === "GYM",
              },
            ]}
          />
          <ErrorAlert message={error} />
          <Button type="submit" className="h-11 w-full text-base" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            Criar e enviar convite
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
