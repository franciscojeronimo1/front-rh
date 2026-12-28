"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { CircleDollarSign, ClipboardList, Gauge, Menu, UserCheck, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { useIsAdmin } from "@/hooks/useIsAdmin"

const ITEMS = [
  { href: "/academia", label: "Painel", icon: Gauge, exact: true },
  { href: "/academia/hoje", label: "Hoje", icon: ClipboardList },
  { href: "/academia/checkin", label: "Presença", icon: UserCheck },
  { href: "/academia/alunos", label: "Alunos", icon: Users },
] as const

const FINANCE_ITEM = { href: "/academia/financeiro", label: "Financeiro", icon: CircleDollarSign } as const

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function GymMobileNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname()
  const isAdmin = useIsAdmin()
  const items = isAdmin ? [...ITEMS, FINANCE_ITEM] : ITEMS

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label="Atalhos da academia"
    >
      <ul className={cn("grid h-16", isAdmin ? "grid-cols-6" : "grid-cols-5")}>
        {items.map((item) => {
          const active = isActive(pathname, item.href, "exact" in item ? item.exact : false)
          const Icon = item.icon
          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                className={cn(
                  "flex h-full min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 font-medium",
                  isAdmin ? "text-[10px]" : "text-[11px]",
                  active ? "text-primary" : "text-slate-500"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            onClick={onOpenMenu}
            className={cn(
              "flex h-full w-full flex-col items-center justify-center gap-0.5 font-medium text-slate-500",
              isAdmin ? "text-[10px]" : "text-[11px]"
            )}
          >
            <Menu className="h-5 w-5" />
            Mais
          </button>
        </li>
      </ul>
    </nav>
  )
}
