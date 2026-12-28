"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { Copy, Loader2, Plus, Radio, RefreshCw, Trash2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { AcademiaPageHeader } from "@/components/academia/academia-page-header"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import {
  createAccessDevice,
  deleteAccessDevice,
  getAccessDevices,
  rotateAccessDeviceToken,
  type AccessDevice,
} from "@/lib/api/gym-access"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { cn } from "@/lib/utils"

export default function CatracasPage() {
  const isAdmin = useIsAdmin()
  const [devices, setDevices] = useState<AccessDevice[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: "Catraca principal", host: "192.168.1.150", port: "3570" })
  const [tokenOnce, setTokenOnce] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<AccessDevice | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await getAccessDevices()
      setDevices(res.devices)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar equipamentos")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleCreate = async () => {
    if (!isAdmin) return
    setCreating(true)
    try {
      const res = await createAccessDevice({
        name: form.name.trim(),
        brand: "TOPDATA",
        host: form.host.trim(),
        port: parseInt(form.port, 10) || 3570,
        connection: "TCP",
        mode: "ONLINE",
      })
      setTokenOnce(res.agentToken)
      toast.success("Equipamento cadastrado")
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao cadastrar")
    } finally {
      setCreating(false)
    }
  }

  const copy = (text: string) => {
    void navigator.clipboard.writeText(text)
    toast.success("Copiado")
  }

  if (!isAdmin) {
    return (
      <div className={academiaDashboardLayout.page}>
        <Alert>
          <AlertDescription>Somente administradores podem gerenciar catracas.</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className={academiaDashboardLayout.page}>
      <div className={`${academiaDashboardLayout.container} max-w-4xl`}>
        <AcademiaPageHeader
          title="Catracas e leitores"
          subtitle="Cadastre o equipamento, copie o token do agente e configure o programa na recepção."
        />

        <Card className={academiaDashboardLayout.card}>
          <CardHeader>
            <CardTitle className={academiaDashboardLayout.panelTitle}>Novo equipamento</CardTitle>
            <CardDescription>Ex.: Topdata Inner em TCP/IP na rede local.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-3">
              <Label>Nome</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Host / IP</Label>
              <Input value={form.host} onChange={(e) => setForm((f) => ({ ...f, host: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Porta TCP</Label>
              <Input value={form.port} onChange={(e) => setForm((f) => ({ ...f, port: e.target.value }))} inputMode="numeric" />
            </div>
            <div className="flex items-end">
              <Button className="w-full rounded-xl" onClick={handleCreate} disabled={creating}>
                {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                Cadastrar
              </Button>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <p className="text-sm text-slate-500">Carregando…</p>
        ) : devices.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum equipamento cadastrado.</p>
        ) : (
          <div className="space-y-3">
            {devices.map((d) => (
              <Card key={d.id} className={academiaDashboardLayout.card}>
                <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{d.name}</p>
                    <p className="text-sm text-slate-500">
                      {d.brand} · {d.host ?? d.ipAddress ?? "—"}
                      {d.port ? `:${d.port}` : ""} · {d.mode}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <Radio className={cn("h-3.5 w-3.5", d.online ? "text-emerald-500" : "text-slate-400")} />
                      {d.online ? "Agente online" : d.agentConfigured ? "Agente offline" : "Token não configurado"}
                      {d.lastSeenAt && (
                        <span className="text-slate-400">· visto {new Date(d.lastSeenAt).toLocaleString("pt-BR")}</span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      className="rounded-xl"
                      onClick={async () => {
                        const res = await rotateAccessDeviceToken(d.id)
                        setTokenOnce(res.agentToken)
                      }}
                    >
                      <RefreshCw className="mr-2 h-4 w-4" /> Novo token
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      aria-label={`Excluir ${d.name}`}
                      onClick={() => setDeleting(d)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Excluir equipamento?"
        description={
          deleting
            ? `A catraca "${deleting.name}" será removida e o token dela deixará de funcionar.`
            : undefined
        }
        confirmLabel="Excluir"
        destructive
        loading={deleteBusy}
        onConfirm={async () => {
          if (!deleting) return
          setDeleteBusy(true)
          try {
            await deleteAccessDevice(deleting.id)
            toast.success("Equipamento excluído")
            setDeleting(null)
            await load()
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Erro ao excluir")
          } finally {
            setDeleteBusy(false)
          }
        }}
      />

      <Dialog open={!!tokenOnce} onOpenChange={(o) => !o && setTokenOnce(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Token do agente (mostrado uma vez)</DialogTitle>
            <DialogDescription>Cole no arquivo config do access-agent na recepção. Não será exibido novamente.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Input readOnly value={tokenOnce ?? ""} className="font-mono text-xs" />
            <Button type="button" variant="outline" onClick={() => tokenOnce && copy(tokenOnce)}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}