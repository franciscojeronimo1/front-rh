/**
 * Lê valor digitado em reais.
 * Aceita 1000, 1000,5, 1.000,50 e 1000.50.
 * Ponto sozinho com grupos de 3 dígitos (1.000) é milhar, não centavo.
 */
export function parseMoneyInput(raw: string): number {
  const text = raw.trim()
  if (!text) return NaN

  if (text.includes(",")) {
    return Number(text.replace(/\./g, "").replace(",", "."))
  }

  if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    return Number(text.replace(/\./g, ""))
  }

  return Number(text)
}

/** Mostra o valor com duas casas: 1000 vira 1.000,00. */
export function formatMoneyInput(raw: string | number): string {
  const amount = typeof raw === "number" ? raw : parseMoneyInput(String(raw))
  if (!Number.isFinite(amount)) return typeof raw === "string" ? raw.trim() : ""
  return amount.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

/** Completa os centavos na hora de salvar, mesmo se o campo ainda estiver sem formatação. */
export function completeMoneyInput(raw: string | null | undefined): string {
  const text = String(raw ?? "").trim()
  if (!text) return ""
  return formatMoneyInput(text)
}

/** Mantém só o que pode fazer parte de um valor enquanto a pessoa digita. */
export function sanitizeMoneyTyping(raw: string): string {
  return raw.replace(/[^\d.,]/g, "")
}

/** Campos numéricos de preço: 99.9 vira 99.90. */
export function formatDecimalField(value: string | number | null | undefined): string {
  if (value == null || value === "") return ""
  const amount = typeof value === "number" ? value : Number(String(value).replace(",", "."))
  if (!Number.isFinite(amount)) return String(value)
  return amount.toFixed(2)
}
