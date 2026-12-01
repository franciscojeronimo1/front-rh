"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { CheckCheck, ChevronLeft, ChevronRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TableSkeleton } from "@/components/ui/table-skeleton"
import {
  createCheckIn,
  getGymMember,
  GYM_NOTIFICATION_HISTORY_DAYS,
  getGymNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type GymMember,
  type GymNotification,
  type PaginationInfo,
} from "@/lib/api"
import { AcademiaPageHeader } from "@/components/academia/academia-page-header"
import { AvisoListItem } from "@/components/academia/aviso-list-item"
import { MembershipDialog } from "@/components/academia/membership-dialog"
import { NOTIFICATIONS_CHANGED_EVENT } from "@/components/academia/notification-bell"
import { notificationMemberId } from "@/lib/academia/notification-actions"
import { cn } from "@/lib/utils"

export default function AvisosPage() {
  const [items, setItems] = useState<GymNotification[]>([])
  const [pagination, setPagination] = useState<PaginationInfo | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [unreadOnly, setUnreadOnly] = useState(true)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [actingId, setActingId] = useState<string | null>(null)
  const [renewMember, setRenewMember] = useState<GymMember | null>(null)
  const [historyDays, setHistoryDays] = useState<number | null>(GYM_NOTIFICATION_HISTORY_DAYS)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const res = await getGymNotifications(
        unreadOnly
          ? { unreadOnly: true, page, limit: 20 }
          : {
              readOnly: true,
              days: GYM_NOTIFICATION_HISTORY_DAYS,
              page,
              limit: 15,
            }
      )
      setItems(res.notifications)
      setPagination(res.pagination)
      setUnreadCount(res.unreadCount)
      setHistoryDays(res.historyDays)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar avisos")
    } finally {
      setLoading(false)
    }
  }, [unreadOnly, page])

  useEffect(() => {
    void load()
  }, [load])

  const markOne = async (n: GymNotification) => {
    if (n.readAt) return
    await markNotificationRead(n.id).catch(() => {})
    const readAt = new Date().toISOString()
    setUnreadCount((c) => Math.max(0, c - 1))
    setItems((prev) =>
      unreadOnly ? prev.filter((i) => i.id !== n.id) : prev.map((i) => (i.id === n.id ? { ...i, readAt } : i))
    )
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
  }

  const markAll = async () => {
    await markAllNotificationsRead().catch(() => {})
    setItems((prev) =>
      unreadOnly ? [] : prev.map((i) => ({ ...i, readAt: i.readAt ?? new Date().toISOString() }))
    )
    setUnreadCount(0)
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
    toast.success("Pendentes marcados como lidos")
    if (!unreadOnly) void load()
  }

  const openRenew = async (n: GymNotification) => {
    const id = notificationMemberId(n)
    if (!id) return
    setActingId(n.id)
    try {
      const { member } = await getGymMember(id)
      setRenewMember(member)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao abrir renovação")
    } finally {
      setActingId(null)
    }
  }

  const registerCheckIn = async (n: GymNotification) => {
    const id = notificationMemberId(n)
    if (!id) return
    setActingId(n.id)
    try {
      await createCheckIn(id)
      toast.success(`Presença registrada para ${n.member?.name ?? "aluno"}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao registrar presença")
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-3xl space-y-5">
        <AcademiaPageHeader
          title="Avisos"
          subtitle="Tudo o que o sistema fez sozinho e o que merece sua atenção."
          actions={
            unreadCount > 0 ? (
              <Button variant="outline" onClick={markAll}>
                <CheckCheck className="mr-2 h-4 w-4" /> Marcar todos como lidos
              </Button>
            ) : undefined
          }
        />

        <div className="flex gap-2">
          {[
            { v: true, label: `Pendentes (${unreadCount})` },
            { v: false, label: "Histórico" },
          ].map((f) => (
            <button
              key={String(f.v)}
              type="button"
              onClick={() => {
                setUnreadOnly(f.v)
                setPage(1)
              }}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                unreadOnly === f.v ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {!unreadOnly && (
          <p className="text-xs text-muted-foreground">
            Últimos {historyDays ?? GYM_NOTIFICATION_HISTORY_DAYS} dias, só o que você já marcou como lido — carregamos{" "}
            {pagination?.limit ?? 15} por vez.
          </p>
        )}

        {loading ? (
          <TableSkeleton rows={6} columns={1} />
        ) : items.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              {unreadOnly
                ? "Nenhum aviso pendente. Tudo em dia."
                : `Nenhum aviso lido nos últimos ${historyDays ?? GYM_NOTIFICATION_HISTORY_DAYS} dias.`}
            </CardContent>
          </Card>
        ) : (
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="divide-y p-1 sm:p-2">
              {items.map((n) => (
                <AvisoListItem
                  key={n.id}
                  notification={n}
                  acting={actingId === n.id}
                  onMarkSeen={markOne}
                  onRenew={openRenew}
                  onCheckIn={registerCheckIn}
                  showActions={unreadOnly}
                />
              ))}
            </CardContent>
          </Card>
        )}

        {pagination && (pagination.hasPrev || pagination.hasNext) && (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Página {pagination.page}
              {pagination.totalPages > 1 ? ` de ${pagination.totalPages}` : ""}
              {!unreadOnly && pagination.total > 0 ? ` · ${pagination.total} no período` : ""}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={!pagination.hasPrev} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" disabled={!pagination.hasNext} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      <MembershipDialog
        member={renewMember}
        open={renewMember !== null}
        onOpenChange={(o) => !o && setRenewMember(null)}
        onSaved={() => {
          setRenewMember(null)
          toast.success("Plano renovado")
          void load()
        }}
      />
    </div>
  )
}