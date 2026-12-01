"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  createCheckIn,
  getGymMember,
  markNotificationRead,
  type GymMember,
  type GymNotification,
} from "@/lib/api"
import { AvisoListItem } from "@/components/academia/aviso-list-item"
import { MembershipDialog } from "@/components/academia/membership-dialog"
import { NOTIFICATIONS_CHANGED_EVENT } from "@/components/academia/notification-bell"
import { notificationMemberId } from "@/lib/academia/notification-actions"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"

export function AcademiaDashboardRecentAvisos({
  notifications,
  unreadCount,
  onChanged,
}: {
  notifications: GymNotification[]
  unreadCount: number
  onChanged: () => void
}) {
  const [items, setItems] = useState(notifications)
  const [unread, setUnread] = useState(unreadCount)
  const [actingId, setActingId] = useState<string | null>(null)
  const [renewMember, setRenewMember] = useState<GymMember | null>(null)

  useEffect(() => {
    setItems(notifications)
    setUnread(unreadCount)
  }, [notifications, unreadCount])

  const markOne = async (n: GymNotification) => {
    if (n.readAt) return
    await markNotificationRead(n.id).catch(() => {})
    setUnread((c) => Math.max(0, c - 1))
    setItems((prev) => prev.filter((i) => i.id !== n.id))
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
    onChanged()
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
      onChanged()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao registrar presença")
    } finally {
      setActingId(null)
    }
  }

  const visible = items.filter((n) => !n.readAt).slice(0, 5)

  return (
    <>
      <Card className={academiaDashboardLayout.card}>
        <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
          <div>
            <CardTitle className={academiaDashboardLayout.panelTitle}>Avisos pendentes</CardTitle>
            <CardDescription className="text-slate-500">
              {unread > 0 ? `${unread} não lido(s) — aja daqui ou marque como lido` : "Nada pendente"}
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-lg border-slate-200">
            <Link href="/academia/avisos">Ver todos</Link>
          </Button>
        </CardHeader>
        <CardContent className="divide-y px-2 pb-2">
          {visible.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500">Nenhum aviso pendente.</p>
          ) : (
            visible.map((n) => (
              <AvisoListItem
                key={n.id}
                notification={n}
                acting={actingId === n.id}
                onMarkSeen={markOne}
                onRenew={openRenew}
                onCheckIn={registerCheckIn}
                showActions
              />
            ))
          )}
        </CardContent>
      </Card>

      <MembershipDialog
        member={renewMember}
        open={renewMember !== null}
        onOpenChange={(o) => !o && setRenewMember(null)}
        onSaved={() => {
          setRenewMember(null)
          toast.success("Plano renovado")
          onChanged()
        }}
      />
    </>
  )
}