"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Building2, Compass } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getAuthToken } from "@/lib/auth"
import { getCachedBusinessType, homePathFor } from "@/lib/business-type"

const REDIRECT_SECONDS = 5

export default function NotFound() {
  const router = useRouter()
  const [target, setTarget] = useState<{ href: string; label: string }>({
    href: "/login",
    label: "Ir para o login",
  })
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS)

  useEffect(() => {
    const token = getAuthToken()
    const href = token ? homePathFor(getCachedBusinessType()) : "/login"
    const label = token ? "Ir para o início" : "Ir para o login"
    setTarget({ href, label })

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)

    const timeout = window.setTimeout(() => {
      router.replace(href)
    }, REDIRECT_SECONDS * 1000)

    return () => {
      window.clearInterval(interval)
      window.clearTimeout(timeout)
    }
  }, [router])

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          className="absolute inset-0 opacity-[0.3] dark:opacity-[0.18]"
          style={{
            backgroundImage: `linear-gradient(to right, oklch(0.45 0.15 250 / 0.08) 1px, transparent 1px),
              linear-gradient(to bottom, oklch(0.45 0.15 250 / 0.08) 1px, transparent 1px)`,
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-primary/15 blur-3xl dark:bg-primary/20" />
        <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <Building2 className="h-7 w-7" />
          </div>
          <span className="text-sm font-semibold tracking-wide text-foreground">Sistema CGS</span>
        </div>

        <Card className="border-2 border-border/80 bg-card/90 shadow-xl backdrop-blur-sm">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
              <Compass className="h-3.5 w-3.5" aria-hidden />
              Erro 404
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight">
              Página não encontrada
            </CardTitle>
            <CardDescription className="text-base leading-relaxed">
              O endereço que você tentou acessar não existe ou não está disponível no momento.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button asChild className="h-11 flex-1 font-semibold">
                <Link href={target.href}>
                  {target.label}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 font-medium"
                onClick={() => router.back()}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar
              </Button>
            </div>

            <p className="text-center text-xs text-muted-foreground">
              Redirecionando automaticamente em{" "}
              <span className="font-semibold text-foreground">{secondsLeft}s</span>...
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
