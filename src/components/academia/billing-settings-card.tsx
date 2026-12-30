"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Loader2, Plus, X } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { ActiveToggle } from "@/components/ui/active-toggle"
import { BillingTemplateEditor, hasTemplateError } from "@/components/academia/billing-template-editor"
import { getBillingSettings, updateBillingSettings, type BillingSettings } from "@/lib/api"

const MAX_STAGES = 6

export const BILLING_SETTINGS_HREF = "/academia/configuracoes#cobrancas"

function stageLabel(stage: number) {
  if (stage === 0) return "No dia do vencimento"
  const n = Math.abs(stage)
  return `${n} dia${n === 1 ? "" : "s"} ${stage < 0 ? "antes" : "depois"}`
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <ActiveToggle checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  )
}

export function BillingSettingsCard() {
  const [form, setForm] = useState<BillingSettings | null>(null)
  const [savedEnabled, setSavedEnabled] = useState(false)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const [days, setDays] = useState("7")
  const [customize, setCustomize] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const [when, setWhen] = useState<"before" | "same" | "after">("after")

  useEffect(() => {
    getBillingSettings()
      .then((s) => {
        setForm(s)
        setSavedEnabled(s.enabled)
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Erro ao carregar a fila de cobrança"))
  }, [])

  // O cartão só existe depois de carregar, então a rolagem automática do navegador pelo #hash não funciona.
  const loaded = !!form
  useEffect(() => {
    if (loaded && window.location.hash === "#cobrancas") cardRef.current?.scrollIntoView({ block: "start" })
  }, [loaded])

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }
  if (!form) return <Skeleton className="h-48 rounded-2xl" />

  const set = <K extends keyof BillingSettings>(key: K, value: BillingSettings[K]) =>
    setForm((f) => (f ? { ...f, [key]: value } : f))

  const max = when === "before" ? 15 : 60
  const n = Number(days)
  const validDays = when === "same" || (Number.isInteger(n) && n >= 1 && n <= max)
  const next = when === "same" ? 0 : when === "before" ? -n : n
  const duplicate = validDays && form.stages.includes(next)
  const full = form.stages.length >= MAX_STAGES
  const showOptions = form.enabled || customize
  const invalidTemplates = hasTemplateError(form.templates, form.templateVars)

  const addStage = () => {
    if (!validDays || duplicate || full) return
    set("stages", [...form.stages, next].sort((a, b) => a - b))
  }

  const save = async () => {
    try {
      setSaving(true)
      // Se as opções estiverem escondidas, descarta um texto inválido que ficou nelas.
      const templates = invalidTemplates ? undefined : form.templates
      const saved = await updateBillingSettings({
        ...form,
        templates,
        defaultTemplates: undefined,
        templateVars: undefined,
      })
      setForm(saved)
      setSavedEnabled(saved.enabled)
      toast.success("Fila de cobrança salva")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card ref={cardRef} id="cobrancas" className="scroll-mt-20 rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg">Fila de cobrança no WhatsApp</CardTitle>
        <CardDescription>
          O sistema separa quem precisa de lembrete e deixa a mensagem pronta. Você confirma cada envio no WhatsApp.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="divide-y">
          <ToggleRow
            title="Usar fila de cobrança"
            description="Quem paga ou renova sai da fila sozinho."
            checked={form.enabled}
            onChange={(v) => set("enabled", v)}
          />
          {showOptions && (
            <>
              <ToggleRow
                title="Incluir Pix na mensagem"
                description="Gera o Pix copia e cola das mensalidades pendentes. Precisa do Mercado Pago conectado. Desligado, vai só o lembrete."
                checked={form.includePix}
                onChange={(v) => set("includePix", v)}
              />
              <ToggleRow
                title="Lembrar renovação de plano"
                description="Inclui planos perto do fim. Como ainda não há mensalidade, vai só o lembrete."
                checked={form.includePlans}
                onChange={(v) => set("includePlans", v)}
              />
            </>
          )}
        </div>

        {showOptions && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Quando lembrar</p>
            <ul className="flex flex-wrap gap-2">
              {form.stages.map((s) => (
                <li key={s} className="flex items-center gap-1 rounded-full border bg-muted/40 py-1 pl-3 pr-1 text-sm">
                  {stageLabel(s)}
                  <button
                    type="button"
                    aria-label={`Remover ${stageLabel(s)}`}
                    className="rounded-full p-1.5 hover:bg-muted"
                    onClick={() => set("stages", form.stages.filter((x) => x !== s))}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            {form.stages.length === 0 && <p className="text-sm text-red-600">Adicione pelo menos um dia.</p>}

            <div className="flex flex-wrap items-center gap-2">
              {when !== "same" && (
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={max}
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  aria-label="Quantidade de dias"
                  className="w-20 text-center"
                />
              )}
              <select
                value={when}
                onChange={(e) => setWhen(e.target.value as typeof when)}
                aria-label="Momento do lembrete"
                className="h-9 rounded-md border bg-background px-2 text-sm"
              >
                <option value="before">dias antes</option>
                <option value="same">no dia do vencimento</option>
                <option value="after">dias depois</option>
              </select>
              <Button type="button" variant="outline" onClick={addStage} disabled={!validDays || duplicate || full}>
                <Plus className="mr-1 h-4 w-4" /> Adicionar
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {full
                ? `Limite de ${MAX_STAGES} lembretes.`
                : !validDays
                  ? `Use um número de 1 a ${max}.`
                  : duplicate
                    ? "Esse dia já está na lista."
                    : "Um lembrete esquecido continua na fila por até 7 dias depois do último dia escolhido."}
            </p>
          </div>
        )}

        {!showOptions && (
          <Button type="button" variant="outline" className="h-auto whitespace-normal" onClick={() => setCustomize(true)}>
            Personalizar dias e textos dos lembretes
          </Button>
        )}

        {showOptions && form.templates && form.defaultTemplates && form.templateVars && (
          <BillingTemplateEditor
            templates={form.templates}
            defaults={form.defaultTemplates}
            allowed={form.templateVars}
            includePix={form.includePix}
            includePlans={form.includePlans}
            onChange={(t) => set("templates", t)}
          />
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {savedEnabled && (
            <Button asChild variant="outline">
              <Link href="/academia/cobrancas">Abrir fila</Link>
            </Button>
          )}
          <Button onClick={save} disabled={saving || form.stages.length === 0 || (showOptions && invalidTemplates)}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar fila
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
