"use client"

import { useCallback, useEffect, useState } from "react"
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

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Data</label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto rounded-xl" />
          </div>
          <div className="flex rounded-xl border border-slate-200 bg-slate-50/80 p-1 text-sm">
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
                  "rounded-lg px-3 py-1.5 font-medium",
                  filter === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button variant="outline" className="rounded-xl" onClick={() => void load()} disabled={loading}>
            Atualizar
          </Button>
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
                    <span className="min-w-0 flex-1 truncate">{l.member?.name ?? "Desconhecido"}</span>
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