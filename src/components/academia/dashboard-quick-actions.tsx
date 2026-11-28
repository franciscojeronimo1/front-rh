"use client"

import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { CreditCard, Settings2, UserCheck, Users } from "lucide-react"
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
}

const ACTIONS: QuickActionItem[] = [
  {
    href: "/academia/checkin",
    title: "Registrar presença",
    description: "Entrada na academia",
    icon: UserCheck,
    tone: "primary",
  },
  {
    href: "/academia/alunos?novo=1",
    title: "Novo aluno",
    description: "Cadastro completo",
    icon: Users,
    tone: "emerald",
  },
  {
    href: "/academia/planos",
    title: "Planos",
    description: "Mensalidades e valores",
    icon: CreditCard,
    tone: "blue",
  },
  {
    href: "/academia/configuracoes",
    title: "Regras automáticas",
    description: "Risco, inatividade e avisos",
    icon: Settings2,
    tone: "slate",
  },
]

export function AcademiaDashboardQuickActions() {
  return (
    <div>
      <h2 className={`mb-3 ${academiaDashboardLayout.sectionLabel}`}>Ações rápidas</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ACTIONS.map(({ href, title, description, icon: Icon, tone }) => (
          <Link key={href} href={href} className="group block">
            <Card className={`h-full ${academiaDashboardLayout.cardInteractive}`}>
              <CardContent className="flex items-center gap-4 p-4">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${academiaQuickActionTone[tone].circle}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{title}</p>
                  <p className="text-sm text-slate-500">{description}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}