"use client"

import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { CalendarClock, CircleDollarSign, ClipboardList, CreditCard, UserCheck, Users } from "lucide-react"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { Card, CardContent } from "@/components/ui/card"
import {
  academiaDashboardLayout,
  academiaQuickActionTone,
  type AcademiaQuickActionTone,
} from "@/lib/academia/dashboard-tokens"

type QuickActionItem = {
  href: string
  title: string
  description: string
  icon: LucideIcon
  tone: AcademiaQuickActionTone
  adminOnly?: boolean
}

const ACTIONS: QuickActionItem[] = [
  {
    href: "/academia/hoje",
    title: "Ação de hoje",
    description: "Cobrança, plano e frequência",
    icon: ClipboardList,
    tone: "primary",
  },
  {
    href: "/academia/checkin",
    title: "Registrar presença",
    description: "Entrada na academia",
    icon: UserCheck,
    tone: "emerald",
  },
  {
    href: "/academia/alunos?novo=1",
    title: "Novo aluno",
    description: "Cadastro completo",
    icon: Users,
    tone: "emerald",
  },
  {
    href: "/academia/renovacoes",
    title: "Renovações",
    description: "Vencendo e vencidos",
    icon: CalendarClock,
    tone: "blue",
  },
  {
    href: "/academia/financeiro",
    title: "Financeiro",
    description: "Receita e inadimplência",
    icon: CircleDollarSign,
    tone: "emerald",
    adminOnly: true,
  },
  {
    href: "/academia/planos",
    title: "Planos",
    description: "Mensalidades e valores",
    icon: CreditCard,
    tone: "blue",
  },
]

export function AcademiaDashboardQuickActions() {
  const isAdmin = useIsAdmin()
  const actions = ACTIONS.filter((a) => !a.adminOnly || isAdmin)

  return (
    <div>
      <h2 className={`mb-3 ${academiaDashboardLayout.sectionLabel}`}>Ações rápidas</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {actions.map(({ href, title, description, icon: Icon, tone }) => (
          <Link key={href} href={href} className="group block">
            <Card className={`h-full ${academiaDashboardLayout.cardInteractive}`}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${academiaQuickActionTone[tone].circle}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-semibold leading-snug text-slate-900">{title}</p>
                    <p className="text-sm leading-snug text-slate-500">{description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}