import { subMonths, parse, format } from "date-fns"

export function previousMonthYm(ym: string): string | null {
  const d = parse(`${ym}-01`, "yyyy-MM-dd", new Date())
  if (Number.isNaN(d.getTime())) return null
  return format(subMonths(d, 1), "yyyy-MM")
}

export function formatMonthCompare(
  current: number,
  previous: number | undefined,
  higherIsBetter: boolean
): { text: string; className: string } | null {
  if (previous === undefined) return null
  if (previous === 0 && current === 0) return null
  if (previous === 0) {
    return {
      text: current > 0 ? "No mês passado estava zerado" : "",
      className: higherIsBetter ? "text-emerald-700" : "text-muted-foreground",
    }
  }
  const diff = current - previous
  const pct = Math.abs(Math.round((diff / Math.abs(previous)) * 1000) / 10)
  const good = higherIsBetter ? diff >= 0 : diff <= 0
  const pctLabel = String(pct).replace(".", ",")
  const text =
    diff === 0
      ? "Igual ao mês passado"
      : diff > 0
        ? `${pctLabel}% a mais que o mês passado`
        : `${pctLabel}% a menos que o mês passado`
  return {
    text,
    className: good ? "text-emerald-700" : "text-amber-800",
  }
}