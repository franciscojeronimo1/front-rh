import type { GymNotification, GymNotificationType } from "@/lib/api"

export type NotificationAction =
  | { kind: "renew"; label: string }
  | { kind: "checkin"; label: string }
  | { kind: "link"; href: string; label: string }

export function notificationMemberId(n: GymNotification): string | null {
  return n.memberId ?? n.member?.id ?? null
}

/** Destino ao clicar no corpo do aviso. */
export function notificationHref(n: GymNotification): string | null {
  const memberId = notificationMemberId(n)
  if (memberId) return `/academia/alunos/${memberId}`
  const action = primaryNotificationAction(n)
  return action?.kind === "link" ? action.href : null
}

export function primaryNotificationAction(n: GymNotification): NotificationAction | null {
  const memberId = notificationMemberId(n)
  const byType: Partial<Record<GymNotificationType, NotificationAction | null>> = {
    PLAN_EXPIRING: memberId ? { kind: "renew", label: "Renovar plano" } : null,
    PLAN_EXPIRED: memberId ? { kind: "renew", label: "Renovar plano" } : null,
    MEMBER_AT_RISK: memberId ? { kind: "checkin", label: "Registrar presença" } : null,
    MEMBER_DEACTIVATED: memberId
      ? { kind: "link", href: `/academia/checkin`, label: "Check-in / reativar" }
      : null,
    MEMBER_REACTIVATED: memberId
      ? { kind: "link", href: `/academia/alunos/${memberId}`, label: "Ver aluno" }
      : null,
    PAYMENT_RECEIVED: memberId
      ? { kind: "link", href: `/academia/alunos/${memberId}`, label: "Ver aluno" }
      : null,
    PAYMENT_ISSUE: memberId
      ? { kind: "link", href: `/academia/alunos/${memberId}`, label: "Cobrar / mensalidades" }
      : { kind: "link", href: "/academia/hoje", label: "Ação de hoje" },
  }
  return byType[n.type] ?? null
}

export function whatsappForNotification(n: GymNotification) {
  const phone = n.member?.phone
  if (!phone) return null
  if (n.type === "MEMBER_AT_RISK") return { phone, name: n.member!.name, template: "miss" as const }
  if (n.type === "PLAN_EXPIRING" || n.type === "PLAN_EXPIRED")
    return { phone, name: n.member!.name, template: "plan" as const }
  if (n.type === "PAYMENT_ISSUE") return { phone, name: n.member!.name, template: "plan" as const }
  return null
}