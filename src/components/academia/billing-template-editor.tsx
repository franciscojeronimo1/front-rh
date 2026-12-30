"use client"

import { useRef, useState } from "react"
import { RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { BillingTemplateKey, BillingTemplates, BillingTemplateVars } from "@/lib/api"

const MAX_LENGTH = 600
const PLACEHOLDER = /\{([^{}]*)\}/g

const KINDS: Record<BillingTemplateKey, { label: string; vencimento: string }> = {
  upcoming: { label: "A vencer", vencimento: "vence amanhã" },
  overdue: { label: "Atrasada", vencimento: "venceu em 10/01/2027" },
  plan: { label: "Renovação", vencimento: "vence amanhã" },
}

function templateError(allowed: string[], text: string) {
  if (text.trim().length > MAX_LENGTH) return `Use no máximo ${MAX_LENGTH} caracteres.`
  const unknown = [...text.matchAll(PLACEHOLDER)].find((m) => !allowed.includes(m[1]))
  return unknown ? `O campo ${unknown[0]} não existe neste lembrete.` : ""
}

export function hasTemplateError(templates?: BillingTemplates, allowed?: BillingTemplateVars) {
  return (
    !!templates &&
    !!allowed &&
    (Object.keys(KINDS) as BillingTemplateKey[]).some((k) => templateError(allowed[k], templates[k]))
  )
}

function preview(key: BillingTemplateKey, allowed: string[], text: string) {
  const vars: Record<string, string> = {
    nome: "Maria",
    academia: "Sua Academia",
    data: "10/01/2027",
    vencimento: KINDS[key].vencimento,
    valor: "R$ 100,00",
    plano: "Mensal",
  }
  return text.replace(PLACEHOLDER, (all, v: string) => (allowed.includes(v) ? (vars[v] ?? all) : all))
}

export function BillingTemplateEditor({
  templates,
  defaults,
  allowed,
  includePix,
  includePlans,
  onChange,
}: {
  templates: BillingTemplates
  defaults: BillingTemplates
  allowed: BillingTemplateVars
  includePix: boolean
  includePlans: boolean
  onChange: (templates: BillingTemplates) => void
}) {
  const [selected, setSelected] = useState<BillingTemplateKey>("upcoming")
  const [touched, setTouched] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)

  // Mantém a aba de renovação visível se houver erro nela, para o dono conseguir corrigir.
  const keys = (Object.keys(KINDS) as BillingTemplateKey[]).filter(
    (k) => k !== "plan" || includePlans || templateError(allowed[k], templates[k])
  )
  const key = keys.includes(selected) ? selected : "upcoming"
  const text = templates[key]
  const error = templateError(allowed[key], text)
  const update = (value: string) => onChange({ ...templates, [key]: value })

  const insert = (v: string) => {
    const el = ref.current
    // Sem cursor posicionado, o campo entra no fim do texto.
    const start = touched && el ? el.selectionStart : text.length
    const end = touched && el ? el.selectionEnd : text.length
    const token = `${!touched && text && !/\s$/.test(text) ? " " : ""}{${v}}`
    setTouched(true)
    update(text.slice(0, start) + token + text.slice(end))
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(start + token.length, start + token.length)
    })
  }

  return (
    <div className="space-y-3 border-t pt-4">
      <div>
        <p className="text-sm font-medium">Texto dos lembretes</p>
        <p className="text-xs text-muted-foreground">
          Os campos entre chaves são preenchidos com os dados de cada aluno. {"{vencimento}"} vira algo como “vence
          amanhã” ou “venceu em 10/01/2027”.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {keys.map((k) => (
          <Button
            key={k}
            type="button"
            size="sm"
            variant={k === key ? "default" : "outline"}
            aria-pressed={k === key}
            className={k !== key && templateError(allowed[k], templates[k]) ? "border-red-500 text-red-600" : undefined}
            onClick={() => {
              setTouched(false)
              setSelected(k)
            }}
          >
            {KINDS[k].label}
          </Button>
        ))}
      </div>

      <textarea
        key={key}
        ref={ref}
        rows={4}
        value={text}
        onFocus={() => setTouched(true)}
        onChange={(e) => update(e.target.value)}
        placeholder={defaults[key]}
        aria-label={`Texto do lembrete: ${KINDS[key].label}`}
        aria-invalid={!!error}
        className="w-full rounded-md border bg-background p-3 text-base sm:text-sm"
      />

      <div className="flex flex-wrap gap-1.5">
        {allowed[key].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => insert(v)}
            className="rounded-full border bg-muted/40 px-2.5 py-1 font-mono text-xs hover:bg-muted"
          >
            {`{${v}}`}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {text.trim() ? `${text.trim().length}/${MAX_LENGTH}` : "Em branco, usamos o texto padrão."}
        </span>
        {text !== defaults[key] && (
          <Button type="button" variant="ghost" size="sm" onClick={() => {
              setTouched(false)
              update(defaults[key])
            }}
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Restaurar padrão
          </Button>
        )}
      </div>

      <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-950">
        <p className="mb-1 text-xs font-medium text-emerald-700">Prévia</p>
        <p className="whitespace-pre-wrap break-words" data-testid="billing-preview">
          {preview(key, allowed[key], text.trim() || defaults[key])}
          {includePix && key !== "plan" && "\n\n[Aqui entra o Pix copia e cola]"}
        </p>
      </div>
    </div>
  )
}
