"use client"

import { useState, useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Toaster } from "sonner"
import { Sidebar } from "@/components/Sidebar"
import { Button } from "@/components/ui/button"
import { Dumbbell, Menu } from "lucide-react"
import { cn } from "@/lib/utils"
import { NotificationBell } from "@/components/academia/notification-bell"
import { HelpMascot } from "@/components/academia/help-mascot"
import { GymMobileNav } from "@/components/academia/gym-mobile-nav"
import { PwaInstallBanner } from "@/components/pwa-install-banner"
import { useBusinessType } from "@/hooks/useBusinessType"
import { useOrganization } from "@/hooks/useOrganization"
import { homePathFor, isPathAllowed } from "@/lib/business-type"

const SIDEBAR_COLLAPSED_KEY = "sidebar-collapsed"

const ROUTES_WITH_SIDEBAR = ["/dashboard", "/academia", "/ponto", "/colaboradores", "/clientes", "/estoque", "/administracao"]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { businessType, isGym: gymEnabled } = useBusinessType()
  const organization = useOrganization()
  const mobileBrandTitle = gymEnabled
    ? organization?.name?.trim() || "Academia"
    : "Sistema CGS"
  const [mounted, setMounted] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    queueMicrotask(() => {
      setMounted(true)
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY)
        setCollapsed(stored === "true")
      }
    })
  }, [])

  const showSidebar =
    mounted &&
    ROUTES_WITH_SIDEBAR.some((route) => pathname === route || pathname.startsWith(route + "/"))

  useEffect(() => {
    queueMicrotask(() => setMobileOpen(false))
  }, [pathname])

  // Academia só vê o módulo Academia; demais empresas não veem a Academia.
  const routeAllowed = !showSidebar || (businessType !== null && isPathAllowed(pathname, businessType))
  useEffect(() => {
    if (showSidebar && businessType !== null && !isPathAllowed(pathname, businessType)) {
      router.replace(homePathFor(businessType))
    }
  }, [showSidebar, businessType, pathname, router])

  const handleToggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      if (typeof window !== "undefined") {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next))
      }
      return next
    })
  }

  if (!showSidebar) {
    return (
      <>
        <Toaster richColors closeButton position="top-right" />
        {children}
        {!pathname.startsWith("/plataforma") && !pathname.startsWith("/convite") && <PwaInstallBanner />}
      </>
    )
  }

  return (
    <>
    <div className="flex min-h-screen bg-background">
      {/* Sidebar - desktop */}
      <div className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:z-40">
        <Sidebar
          collapsed={collapsed}
          onToggleCollapsed={handleToggleCollapsed}
        />
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar - mobile (drawer) */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-sidebar border-r border-sidebar-border transform transition-transform duration-200 ease-in-out lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Sidebar onClose={() => setMobileOpen(false)} />
      </div>

      {/* Main content */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-16" : "lg:pl-64"
        )}
      >
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b bg-background px-3 pt-[env(safe-area-inset-top)] lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <span className="flex min-w-0 items-center gap-2 font-semibold">
            {gymEnabled && (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Dumbbell className="h-4 w-4" strokeWidth={2} />
              </span>
            )}
            <span className="truncate">{mobileBrandTitle}</span>
          </span>
          {gymEnabled && (
            <>
              <HelpMascot variant="header" />
              <NotificationBell />
            </>
          )}
        </header>

        {/* Desktop: barra superior com avisos da academia */}
        {gymEnabled && (
          <div className="sticky top-0 z-30 hidden h-14 items-center justify-end gap-2 border-b bg-background/80 px-6 backdrop-blur lg:flex">
            <NotificationBell />
          </div>
        )}

        <main className={cn("min-w-0 flex-1 overflow-x-hidden", gymEnabled && "pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-20")}>
          {routeAllowed ? (
            children
          ) : (
            <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground">
              Carregando...
            </div>
          )}
        </main>
      </div>
      {gymEnabled && <GymMobileNav onOpenMenu={() => setMobileOpen(true)} />}
      {gymEnabled && <HelpMascot variant="floating" />}
    </div>
    <PwaInstallBanner aboveNav={gymEnabled} />
    <Toaster richColors closeButton position="top-right" />
    </>
  )
}
