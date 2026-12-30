"use client"

import Link from "next/link"
import { AlertTriangle, BadgeCheck, CalendarClock, CalendarX2, ChevronRight, CircleAlert, PartyPopper, UserX } from "lucide-react"
import { cn } from "@/lib/utils"
import type { GymNotification, GymNotificationType } from "@/lib/api"
import { formatRelative } from "@/lib/academia/format"

const ICONS: Record<GymNotificationType, { icon: typeof AlertTriangle; className: string }> = {
  MEMBER_AT_RISK: { icon: AlertTriangle, className: "bg-amber-100 text-amber-700" },
  MEMBER_DEACTIVATED: { icon: UserX, className: "bg-slate-200 text-slate-700" },
  MEMBER_REACTIVATED: { icon: PartyPopper, className: "bg-emerald-100 text-emerald-700" },
  PLAN_EXPIRING: { icon: CalendarClock, className: "bg-blue-100 text-blue-700" },
  PLAN_EXPIRED: { icon: CalendarX2, className: "bg-red-100 text-red-700" },
  PAYMENT_RECEIVED: { icon: BadgeCheck, className: "bg-emerald-100 text-emerald-700" },
  PAYMENT_ISSUE: { icon: CircleAlert, className: "bg-red-100 text-red-700" },
}

export function NotificationItem({
  notification,
  compact,
  href,
  onClick,
}: {
  notification: GymNotification
  compact?: boolean
  /** Com href o aviso vira link; sem href e com onClick, vira botão. */
  href?: string | null
  onClick?: () => void
}) {
  const { icon: Icon, className } = ICONS[notification.type] ?? ICONS.MEMBER_AT_RISK
  const unread = !notification.readAt
  const classes = cn(
    "group flex w-full items-start gap-3 text-left",
    compact && "cursor-pointer rounded-lg p-3 transition-colors hover:bg-muted/60",
    compact && unread && "bg-primary/5"
  )

  const content = (
    <>
      <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full", className)}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span
            className={cn(
              "text-sm text-foreground",
              unread ? "font-semibold" : "font-medium",
              href && !compact && "group-hover:underline"
            )}
          >
            {notification.title}
          </span>
          {unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Não lido" />}
        </span>
        <span className={cn("mt-0.5 block text-xs text-muted-foreground", compact && "line-clamp-2")}>
          {notification.message}
        </span>
        <span className="mt-1 block text-[11px] text-muted-foreground/80">{formatRelative(notification.createdAt)}</span>
      </span>
      {href && <ChevronRight className="h-4 w-4 shrink-0 self-center text-muted-foreground" aria-hidden />}
    </>
  )

  if (href) {
    return (
      <Link href={href} onClick={onClick} className={classes}>
        {content}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    )
  }
  return <div className={classes}>{content}</div>
}
