"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  getGymFinancePayments,
  type GymFinancePaymentKind,
  type GymFinancePaymentList,
  type GymFinancePaymentRow,
} from "@/lib/api"
import { PAYMENT_METHOD_LABEL, formatDateBR, formatMoney } from "@/lib/academia/format"
import { maskFinanceDisplay } from "@/hooks/useHideFinanceValues"

const PAGE_SIZE = 30

const COPY: Record<
  GymFinancePaymentKind,
  { title: string; empty: string; description: string }
> = {
  paid: {
    title: "Mensalidades pagas",
    empty: "Nenhuma mensalidade paga neste mês.",
    description: "Conta pela data em que o pagamento entrou.",
  },
  open: {
    title: "Ainda vão vencer",
    empty: "Nenhuma mensalidade deste mês ainda no prazo.",
    description: "Vencem neste mês e a data de hoje ainda não passou.",
  },
  overdue: {
    title: "Venceram e não pagaram",
    empty: "Nenhuma mensalidade deste mês ficou em atraso.",
    description: "Venciam neste mês, a data já passou e o pagamento ainda não entrou.",
  },
}

function monthTitle(ym: string) {
  const [year, month] = ym.split("-")
  const names = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
  ]
  const index = Number(month) - 1
  const name = names[index]
  if (!year || !name) return ym
  return `${name} de ${year}`
}

export function FinancePaymentsDialog({
  month,
  kind,
  hideValues,
  onClose,
}: {
  month: string
  kind: GymFinancePaymentKind | null
  hideValues: boolean
  onClose: () => void
}) {
  const [summary, setSummary] = useState<GymFinancePaymentList | null>(null)
  const [rows, setRows] = useState<GymFinancePaymentRow[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState("")
  const [query, setQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const queryRef = useRef(debouncedQuery)
  queryRef.current = debouncedQuery

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => window.clearTimeout(handle)
  }, [query])

  useEffect(() => {
    if (!kind) return
    let cancelled = false
    const handle = window.setTimeout(() => {
      setLoading(true)
      getGymFinancePayments(month, kind, { page: 1, limit: PAGE_SIZE, q: debouncedQuery })
        .then((res) => {
          if (cancelled) return
          setSummary(res)
          setRows(res.payments)
          setPage(res.page)
          setHasMore(res.hasMore)
          setError("")
        })
        .catch((err) => {
          if (!cancelled) setError(err instanceof Error ? err.message : "Erro ao carregar a lista")
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(handle)
    }
  }, [kind, month, debouncedQuery])

  const loadMore = async () => {
    if (!kind || loadingMore || !hasMore) return
    const requestQuery = debouncedQuery
    setLoadingMore(true)
    try {
      const res = await getGymFinancePayments(month, kind, {
        page: page + 1,
        limit: PAGE_SIZE,
        q: requestQuery,
      })
      if (queryRef.current !== requestQuery) return
      setRows((current) => [...current, ...res.payments])
      setPage(res.page)
      setHasMore(res.hasMore)
      setSummary(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar mais alunos")
    } finally {
      setLoadingMore(false)
    }
  }

  const copy = kind ? COPY[kind] : null
  const searching = debouncedQuery.length > 0
  const showSearch = (summary?.count ?? 0) > 8 || query.length > 0

  return (
    <Dialog open={kind !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {copy?.title} em {monthTitle(month)}
          </DialogTitle>
          <DialogDescription>{copy?.description}</DialogDescription>
        </DialogHeader>

        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
            Carregando…
          </p>
        ) : error && !summary ? (
          <p className="py-6 text-center text-sm text-destructive">{error}</p>
        ) : summary ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-2 rounded-xl bg-slate-50 px-3 py-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total da lista</p>
                <p className="text-lg font-semibold text-slate-900">
                  {maskFinanceDisplay(formatMoney(summary.total), hideValues)}
                </p>
              </div>
              <p className="text-sm text-slate-600">
                {summary.count === 1 ? "1 mensalidade" : `${summary.count} mensalidades`}
              </p>
            </div>

            {showSearch ? (
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar aluno"
                aria-label="Buscar aluno"
              />
            ) : null}

            {searching ? (
              <p className="text-xs text-muted-foreground">
                {summary.matchedCount === 1
                  ? "1 aluno encontrado"
                  : `${summary.matchedCount} alunos encontrados`}
              </p>
            ) : null}

            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              {summary.count === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">{copy?.empty}</p>
              ) : rows.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Nenhum aluno com esse nome.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <li key={row.id} className="flex items-start gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/academia/alunos/${row.memberId}`}
                          className="font-medium text-slate-900 hover:underline"
                        >
                          {row.memberName}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {kind === "paid"
                            ? `Pago em ${formatDateBR(row.paidAt)}${row.method ? ` · ${PAYMENT_METHOD_LABEL[row.method]}` : ""}`
                            : `Vence em ${formatDateBR(row.dueDate)}`}
                          {row.planName ? ` · ${row.planName}` : ""}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-slate-900">
                        {maskFinanceDisplay(formatMoney(row.amount), hideValues)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {rows.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                Mostrando {rows.length} de {searching ? summary.matchedCount : summary.count}.
              </p>
            ) : null}

            {error ? <p className="text-sm text-destructive">{error}</p> : null}

            {hasMore ? (
              <Button type="button" variant="outline" onClick={() => void loadMore()} disabled={loadingMore}>
                {loadingMore ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Ver mais
              </Button>
            ) : null}
          </>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
