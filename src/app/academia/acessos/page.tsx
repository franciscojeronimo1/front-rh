"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { format } from "date-fns"
import { getAccessLogs, type AccessLogRow } from "@/lib/api/gym-access"
import { AcademiaPageHeader } from "@/components/academia/academia-page-header"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type Filter = "ALL" | "GRANTED" | "DENIED"

export default function AcessosPage() {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [filter, setFilter] = useState<Filter>("ALL")
  const [logs, setLogs] = useState<AccessLogRow[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAccessLogs({ date, result: filter })
      setLogs(res.logs)
    } finally {
      setLoading(false)
    }
  }, [date, filter])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className={academiaDashboardLayout.page}>
      <div className={academiaDashboardLayout.container}>
        <AcademiaPageHeader title="Acessos do dia" subtitle="Eventos da catraca (liberados e negados), exceto presença manual da recepção." />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-medium text-slate-500">Data</label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-xl"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-medium text-slate-500">Resultado</label>
            <div className="flex h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 p-1 text-sm">
              {(
                [
                  ["ALL", "Todos"],
                  ["GRANTED", "Liberados"],
                  ["DENIED", "Negados"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={cn(
                    "flex flex-1 items-center justify-center rounded-lg px-1 font-medium",
                    filter === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="min-w-0">
            <label className="mb-1 hidden text-xs font-medium sm:block sm:invisible" aria-hidden>
              Resultado
            </label>
            <Button
              variant="outline"
              className="h-10 w-full rounded-xl"
              onClick={() => void load()}
              disabled={loading}
            >
              Atualizar
            </Button>
          </div>
        </div>

        <Card className={academiaDashboardLayout.card}>
          <CardContent className="p-0">
            {loading ? (
              <p className="p-6 text-sm text-slate-500">Carregando…</p>
            ) : logs.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">Nenhum evento neste dia.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {logs.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                    <span className="w-14 font-mono text-slate-500">{format(new Date(l.occurredAt), "HH:mm")}</span>
                    <span className={cn("font-medium", l.result === "GRANTED" ? "text-emerald-700" : "text-red-700")}>
                      {l.result === "GRANTED" ? "Liberado" : "Negado"}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {l.member?.id ? (
                        <Link
                          href={`/academia/alunos/${l.member.id}`}
                          className="font-medium text-slate-900 underline-offset-2 hover:text-primary hover:underline"
                        >
                          {l.member.name}
                        </Link>
                      ) : (
                        "Desconhecido"
                      )}
                    </span>
                    <span className="text-xs text-slate-500">{l.device?.name ?? "—"} · {l.reason ?? l.denialCode ?? ""}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}