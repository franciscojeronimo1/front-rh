"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { getOrganization, type Organization } from "@/lib/api/organization"
import {
  getCachedOrganization,
  getOrganizationInflight,
  resetOrganizationCache,
  setCachedOrganization,
  setOrganizationInflight,
} from "@/lib/organization-cache"

export { resetOrganizationCache }

function loadOrganization(): Promise<Organization | null> {
  if (typeof window === "undefined" || !localStorage.getItem("token")) {
    return Promise.resolve(null)
  }
  const known = getCachedOrganization()
  if (known) return Promise.resolve(known)
  let promise = getOrganizationInflight()
  if (!promise) {
    promise = getOrganization().then((org) => {
      setCachedOrganization(org)
      return org
    })
    setOrganizationInflight(promise)
    void promise.finally(() => setOrganizationInflight(null))
  }
  return promise.catch(() => null)
}

/** Dados da empresa (nome, tipo) para marca no menu e cabeçalhos. */
export function useOrganization() {
  const pathname = usePathname()
  const [organization, setOrganization] = useState<Organization | null>(getCachedOrganization())

  useEffect(() => {
    let cancelled = false
    void loadOrganization().then((org) => {
      if (!cancelled) setOrganization(org)
    })
    return () => {
      cancelled = true
    }
  }, [pathname])

  return organization
}