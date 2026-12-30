"use client"

import { Fragment, useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  LayoutDashboard,
  Clock,
  Users,
  UserRound,
  Package,
  Building2,
  LogOut,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
  Boxes,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  FileBarChart,
  Crown,
  Dumbbell,
  Gauge,
  UserCheck,
  Bell,
  CalendarClock,
  ClipboardList,
  Settings2,
  CreditCard,
  CircleDollarSign,
  DoorOpen,
  ScanLine,
  MessageCircle,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useSubscription } from "@/hooks/useSubscription"
import { useBusinessType } from "@/hooks/useBusinessType"
import { useOrganization } from "@/hooks/useOrganization"
import { homePathFor } from "@/lib/business-type"
import { clearAuth } from "@/lib/auth"

interface User {
  id: string
  name: string
  email: string
  role: "ADMIN" | "STAFF"
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, standard: true },
  {
    href: "/academia",
    label: "Academia",
    icon: Dumbbell,
    gym: true,
    children: [
      { href: "/academia", label: "Painel", icon: Gauge },
      { href: "/academia/hoje", label: "Ação de hoje", icon: ClipboardList },
      { href: "/academia/checkin", label: "Registrar presença", icon: UserCheck },
      { href: "/academia/alunos", label: "Alunos", icon: Users },
      { href: "/academia/planos", label: "Planos", icon: CreditCard },
      { href: "/academia/financeiro", label: "Financeiro", icon: CircleDollarSign, admin: true },
      { href: "/academia/cobrancas", label: "Cobranças", icon: MessageCircle, admin: true },
      { href: "/academia/renovacoes", label: "Renovações", icon: CalendarClock },
      { href: "/academia/acessos", label: "Acessos do dia", icon: ScanLine },
      { href: "/academia/avisos", label: "Avisos", icon: Bell },
      { href: "/academia/configuracoes/catracas", label: "Catracas", icon: DoorOpen },
      { href: "/academia/configuracoes", label: "Regras automáticas", icon: Settings2 },
    ],
  },
  { href: "/ponto", label: "Bater Ponto", icon: Clock, premium: true, standard: true },
  { href: "/colaboradores", label: "Colaboradores", icon: Users, admin: true, premium: true, standard: true },
  { href: "/clientes", label: "Clientes", icon: UserRound, standard: true },
  {
    href: "/estoque",
    label: "Estoque",
    icon: Package,
    premium: true,
    standard: true,
    children: [
      { href: "/estoque", label: "Visão geral", icon: Boxes },
      { href: "/estoque/produtos", label: "Produtos", icon: Package },
      { href: "/estoque/entrada", label: "Entrada", icon: ArrowDownToLine },
      { href: "/estoque/saida", label: "Saída", icon: ArrowUpFromLine },
      { href: "/estoque/movimentacoes", label: "Movimentações", icon: History },
      { href: "/estoque/relatorios", label: "Relatórios", icon: FileBarChart },
    ],
  },
  { href: "/administracao", label: "Administração", icon: Building2, admin: true, standard: true },
] as const

function NavLink({
  href,
  label,
  icon: Icon,
  disabled,
  disabledReason,
  collapsed,
}: {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  disabled?: boolean
  disabledReason?: string
  collapsed?: boolean
}) {
  const pathname = usePathname()
  const isActive = pathname === href || pathname.startsWith(`${href}/`)

  if (disabled) {
    return (
      <div
        title={disabledReason}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground cursor-not-allowed opacity-60",
          collapsed && "justify-center px-2"
        )}
      >
        <Icon className="h-5 w-5 shrink-0" />
        {!collapsed && (
          <>
            <span className="truncate">{label}</span>
            {disabledReason?.includes("Premium") && <Crown className="h-4 w-4 ml-auto shrink-0" />}
          </>
        )}
      </div>
    )
  }

  return (
    <Link
      href={href}
      title={collapsed ? label : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        collapsed && "justify-center px-2",
        isActive
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  )
}

type NavItemWithChildrenType = Extract<(typeof navItems)[number], { children: readonly unknown[] }>

function NavItemWithChildren({
  item,
  isPremium,
  pathname,
  collapsed,
  onClose,
}: {
  item: NavItemWithChildrenType
  isAdmin: boolean
  isPremium: boolean
  pathname: string
  collapsed?: boolean
  onClose?: () => void
}) {
  const [open, setOpen] = useState(pathname.startsWith(item.href))
  const Icon = item.icon
  const disabled = "premium" in item && item.premium && !isPremium

  if (disabled) {
    return (
      <div
        title="Plano Premium necessário"
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground cursor-not-allowed opacity-60",
          collapsed && "justify-center px-2"
        )}
      >
        <Icon className="h-5 w-5 shrink-0" />
        {!collapsed && (
          <>
            <span className="truncate">{item.label}</span>
            <Crown className="h-4 w-4 ml-auto shrink-0" />
          </>
        )}
      </div>
    )
  }

  const isParentActive = pathname.startsWith(item.href)

  if (collapsed) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title={item.label}
            className={cn(
              "flex w-full items-center justify-center rounded-lg p-2 text-sm font-medium transition-colors",
              isParentActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" className="w-48">
          {item.children?.map((child) => {
            const ChildIcon = child.icon
            return (
              <DropdownMenuItem key={child.href} asChild>
                <Link href={child.href} onClick={onClose}>
                  <ChildIcon className="h-4 w-4" />
                  {child.label}
                </Link>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          isParentActive
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )}
      >
        <Icon className="h-5 w-5 shrink-0" />
        <span className="truncate flex-1 text-left">{item.label}</span>
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0" />
        )}
      </button>
      {open && item.children && (
        <div className="ml-4 space-y-0.5 border-l border-sidebar-border pl-3">
          {item.children.map((child) => {
            const ChildIcon = child.icon
            const isChildActive = pathname === child.href
            return (
              <Link
                key={child.href}
                href={child.href}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                  isChildActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                )}
              >
                <ChildIcon className="h-4 w-4 shrink-0" />
                <span className="truncate">{child.label}</span>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

interface SidebarProps {
  onClose?: () => void
  collapsed?: boolean
  onToggleCollapsed?: () => void
}

export function Sidebar({ onClose, collapsed = false, onToggleCollapsed }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { isPremium: isPremiumPlan, isBillingManual } = useSubscription()
  // Cobrança manual: tudo liberado e nada de coroa/upgrade
  const isPremium = isPremiumPlan || isBillingManual
  const { businessType, isGym: gymEnabled } = useBusinessType()
  const organization = useOrganization()
  const [user, setUser] = useState<User | null>(null)

  const isGymMode = gymEnabled && businessType === "GYM"
  const BrandIcon = isGymMode ? Dumbbell : Package
  const brandTitle = isGymMode ? organization?.name?.trim() || "Sua academia" : "Sistema CGS"
  const brandSubtitle = isGymMode ? "Gestão · Sistema CGS" : organization?.name?.trim() || undefined

  useEffect(() => {
    queueMicrotask(() => {
      if (typeof window !== "undefined") {
        const userData = localStorage.getItem("user")
        setUser(userData ? (JSON.parse(userData) as User) : null)
      }
    })
  }, [])

  const isAdmin = user?.role === "ADMIN"
  const isCollapsed = collapsed && !!onToggleCollapsed

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      clearAuth()
      router.push("/login")
    }
  }

  return (
    <aside
      className={cn(
        "flex h-full flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-200",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      <div
        className={cn(
          "flex min-h-14 shrink-0 items-center border-b border-sidebar-border py-3",
          isCollapsed ? "justify-center px-0" : "px-4"
        )}
      >
        <Link
          href={homePathFor(businessType)}
          onClick={onClose}
          title={brandTitle}
          className={cn(
            "flex min-w-0 items-center",
            isCollapsed ? "justify-center p-2" : "gap-3"
          )}
        >
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary",
              isCollapsed ? "h-10 w-10" : "h-10 w-10"
            )}
          >
            <BrandIcon className="h-5 w-5" strokeWidth={2} />
          </span>
          {!isCollapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold leading-tight text-sidebar-foreground">
                {brandTitle}
              </span>
              {brandSubtitle && (
                <span className="mt-0.5 block truncate text-[11px] font-medium text-muted-foreground">
                  {brandSubtitle}
                </span>
              )}
            </span>
          )}
        </Link>
      </div>

      <nav className={cn("flex-1 overflow-y-auto p-3 space-y-1", isCollapsed && "px-2")}>
        {navItems.map((item) => {
          // Menu por tipo de empresa: academia vê só Academia (+ Administração); as demais, o sistema atual
          if (businessType === null && (("gym" in item && item.gym) || ("standard" in item && item.standard))) return null
          if ("gym" in item && item.gym && !gymEnabled) return null
          if ("standard" in item && item.standard && gymEnabled) return null
          if ("children" in item && item.children) {
            const flattenGym = isGymMode && "gym" in item && item.gym
            if (flattenGym) {
              return (
                <Fragment key={item.href}>
                  {!isCollapsed && (
                    <p className="px-3 pb-1.5 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Menu
                    </p>
                  )}
                  {item.children
                    .filter((child) => !("admin" in child && child.admin) || isAdmin)
                    .map((child) => (
                      <div key={child.href} onClick={onClose}>
                        <NavLink
                          href={child.href}
                          label={child.label}
                          icon={child.icon}
                          collapsed={isCollapsed}
                        />
                      </div>
                    ))}
                </Fragment>
              )
            }
            return (
              <NavItemWithChildren
                key={item.href}
                item={item}
                isAdmin={!!isAdmin}
                isPremium={!!isPremium}
                pathname={pathname}
                collapsed={isCollapsed}
                onClose={onClose}
              />
            )
          }

          const disabledByAdmin = "admin" in item && item.admin && !isAdmin
          const disabledByPremium = "premium" in item && item.premium && !isPremium
          const disabled = disabledByAdmin || disabledByPremium
          const disabledReason = disabledByAdmin
            ? "Apenas para administradores"
            : disabledByPremium
              ? "Plano Premium necessário"
              : undefined

          return (
            <div key={item.href} onClick={onClose}>
              <NavLink
                href={item.href}
                label={item.label}
                icon={item.icon}
                disabled={disabled}
                disabledReason={disabledReason}
                collapsed={isCollapsed}
              />
            </div>
          )
        })}
      </nav>

      <div
        className={cn(
          "border-t border-sidebar-border p-3 space-y-2",
          isCollapsed && "px-2"
        )}
      >
        {user && !isCollapsed && (
          <div className="px-3 py-2 rounded-lg bg-sidebar-accent/50">
            <p className="text-sm font-medium truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
        )}
        {onToggleCollapsed && (
          <Button
            variant="ghost"
            size={isCollapsed ? "icon" : "default"}
            className={cn(
              "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isCollapsed ? "w-full" : "w-full justify-start gap-3"
            )}
            onClick={onToggleCollapsed}
            title={isCollapsed ? "Expandir menu" : "Recolher menu"}
          >
            {isCollapsed ? (
              <PanelLeft className="h-5 w-5" />
            ) : (
              <>
                <PanelLeftClose className="h-5 w-5" />
                Recolher menu
              </>
            )}
          </Button>
        )}
        <Button
          variant="ghost"
          size={isCollapsed ? "icon" : "default"}
          className={cn(
            "w-full text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            isCollapsed ? "" : "justify-start gap-3"
          )}
          onClick={handleLogout}
          title={isCollapsed ? "Sair" : undefined}
        >
          <LogOut className="h-5 w-5" />
          {!isCollapsed && <span>Sair</span>}
        </Button>
      </div>
    </aside>
  )
}
