"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ClipboardList, Gauge, Menu, UserCheck, Users } from "lucide-react"
import { cn } from "@/lib/utils"

const ITEMS = [
  { href: "/academia", label: "Painel", icon: Gauge, exact: true },
  { href: "/academia/hoje", label: "Hoje", icon: ClipboardList },
  { href: "/academia/checkin", label: "Presença", icon: UserCheck },
  { href: "/academia/alunos", label: "Alunos", icon: Users },
] as const

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function GymMobileNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname()

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label="Atalhos da academia"
    >
      <ul className="grid h-16 grid-cols-5">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item.href, "exact" in item ? item.exact : false)
          const Icon = item.icon
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                  active ? "text-primary" : "text-slate-500"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            onClick={onOpenMenu}
            className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500"
          >
            <Menu className="h-5 w-5" />
            Mais
          </button>
        </li>
      </ul>
    </nav>
  )
}
