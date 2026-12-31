"use client"

import { useEffect, useEffectEvent } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

/** "?novo=1" na URL abre o formulário da tela, mesmo se ela já estiver aberta. */
export function useOpenFromQuery(enabled: boolean, onOpen: () => void) {
  const router = useRouter()
  const pathname = usePathname()
  const requested = useSearchParams().get("novo") === "1"
  const open = useEffectEvent(onOpen)

  useEffect(() => {
    if (!enabled || !requested) return
    const t = setTimeout(() => {
      open()
      // Limpa a URL para o mesmo atalho funcionar de novo.
      router.replace(pathname, { scroll: false })
    }, 0)
    return () => clearTimeout(t)
  }, [enabled, requested, router, pathname])
}
