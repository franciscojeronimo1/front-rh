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
      text: current > 0 ? "Acima do mês anterior (era zero)" : "",
      className: higherIsBetter ? "text-emerald-700" : "text-muted-foreground",
    }
  }
  const diff = current - previous
  const pct = Math.round((diff / previous) * 1000) / 10
  const good = higherIsBetter ? diff >= 0 : diff <= 0
  const sign = pct > 0 ? "+" : ""
  return {
    text: `${sign}${pct}% vs mês anterior`,
    className: good ? "text-emerald-700" : "text-amber-800",
  }
}