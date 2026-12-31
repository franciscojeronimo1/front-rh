"use client"

import { useEffect } from "react"

export const SCROLL_TO_HASH_EVENT = "scroll-to-hash"

/**
 * Rola até o elemento indicado no #hash depois que a página carrega.
 * Os cartões carregam em tempos diferentes, então acompanha a mudança de altura por um instante.
 */
export function useScrollToHash(ready: boolean) {
  useEffect(() => {
    if (!ready) return
    let stop = () => {}

    const follow = (id: string) => {
      stop()
      if (!id) return
      const scroll = () => document.getElementById(id)?.scrollIntoView({ block: "start" })
      const observer = new ResizeObserver(scroll)
      observer.observe(document.body)
      const timer = setTimeout(() => stop(), 2500)
      const events = ["wheel", "touchstart", "keydown", "pointerdown"]
      stop = () => {
        observer.disconnect()
        clearTimeout(timer)
        events.forEach((e) => window.removeEventListener(e, stop))
      }
      events.forEach((e) => window.addEventListener(e, stop, { passive: true }))
      scroll()
    }

    const onRequest = (e: Event) => follow((e as CustomEvent<string>).detail)
    const onHashChange = () => follow(window.location.hash.slice(1))
    onHashChange()
    window.addEventListener(SCROLL_TO_HASH_EVENT, onRequest)
    window.addEventListener("hashchange", onHashChange)
    return () => {
      stop()
      window.removeEventListener(SCROLL_TO_HASH_EVENT, onRequest)
      window.removeEventListener("hashchange", onHashChange)
    }
  }, [ready])
}
