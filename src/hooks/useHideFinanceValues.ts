"use client"

import { useCallback, useEffect, useState } from "react"

const STORAGE_KEY = "academia-finance-values-hidden"

/** Valores financeiros ocultos por padrão (olho fechado). Preferência persiste no navegador. */
export function useHideFinanceValues() {
  const [hidden, setHidden] = useState(true)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw === "0") setHidden(false)
    } catch {
      /* privado / indisponível */
    }
  }, [])

  const toggle = useCallback(() => {
    setHidden((prev) => {
      const next = !prev
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0")
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  return { hidden, toggle }
}

export function maskFinanceDisplay(formatted: string, hidden: boolean): string {
  return hidden ? "••••" : formatted
}