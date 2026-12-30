"use client"

import Link from "next/link"
import { CalendarClock, Check, ExternalLink, Loader2, MessageCircle, UserCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { GymNotification } from "@/lib/api"
import { NotificationItem } from "@/components/academia/notification-item"
import {
  notificationHref,
  notificationMemberId,
  primaryNotificationAction,
  whatsappForNotification,
} from "@/lib/academia/notification-actions"
import { whatsappLink } from "@/lib/academia/format"
import { cn } from "@/lib/utils"

export function AvisoListItem({
  notification,
  acting,
  onMarkSeen,
  onRenew,
  onCheckIn,
  showActions = true,
}: {
  notification: GymNotification
  acting: boolean
  onMarkSeen: (n: GymNotification) => void
  onRenew: (n: GymNotification) => void
  onCheckIn: (n: GymNotification) => void
  /** false = sem botões de ação (histórico) */
  showActions?: boolean
}) {
  const unread = !notification.readAt
  const action = primaryNotificationAction(notification)
  const memberId = notificationMemberId(notification)
  const wa = whatsappForNotification(notification)
  const waUrl = wa ? whatsappLink(wa.phone, wa.name, wa.template) : null

  return (
    <div
      className={cn(
        "rounded-xl px-3 py-3 transition-colors sm:px-4",
        unread && "bg-primary/[0.04]"
      )}
    >
      {/* Aqui o aviso só sai dos pendentes pelo botão, como nos outros atalhos. */}
      <NotificationItem notification={notification} href={notificationHref(notification)} />
      {!showActions ? null : (
      <div className="mt-2 flex flex-wrap items-center gap-2 pl-11">
        {action?.kind === "renew" && (
          <Button size="sm" className="h-8 gap-1.5 rounded-lg text-xs" disabled={acting} onClick={() => onRenew(notification)}>
            {acting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CalendarClock className="h-3.5 w-3.5" />}
            {action.label}
          </Button>
        )}
        {action?.kind === "checkin" && (
          <Button
            size="sm"
            variant="secondary"
            className="h-8 gap-1.5 rounded-lg text-xs"
            disabled={acting}
            onClick={() => onCheckIn(notification)}
          >
            {acting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5" />}
            {action.label}
          </Button>
        )}
        {action?.kind === "link" && (
          <Button asChild size="sm" variant="secondary" className="h-8 gap-1.5 rounded-lg text-xs">
            <Link href={action.href}>
              <ExternalLink className="h-3.5 w-3.5" />
              {action.label}
            </Link>
          </Button>
        )}
        {memberId && (
          <Button asChild size="sm" variant="outline" className="h-8 rounded-lg text-xs">
            <Link href={`/academia/alunos/${memberId}`}>
              Ficha do aluno
            </Link>
          </Button>
        )}
        {waUrl && (
          <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 rounded-lg text-xs text-emerald-800 hover:bg-emerald-50">
            <a href={waUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          </Button>
        )}
        {unread && (
          <Button
            size="sm"
            variant="outline"
            className="ml-auto h-8 gap-1.5 rounded-lg text-xs sm:ml-0"
            disabled={acting}
            title="Some da lista de pendentes; continua no histórico"
            onClick={() => onMarkSeen(notification)}
          >
            <Check className="h-3.5 w-3.5" />
            Marcar como lido
          </Button>
        )}
      </div>
      )}
    </div>
  )
}