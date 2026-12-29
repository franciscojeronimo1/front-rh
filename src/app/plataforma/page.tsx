"use client"

import { useCallback, useEffect, useState } from "react"
import { Loading } from "@/components/platform/shared"
import { PlatformLogin } from "@/components/platform/platform-login"
import { PlatformDashboard } from "@/components/platform/platform-dashboard"
import { getPlatformSession, type PlatformAdmin } from "@/lib/api/platform"

export default function PlataformaPage() {
  const [admin, setAdmin] = useState<PlatformAdmin | null | undefined>(undefined)
  const [notice, setNotice] = useState("")

  useEffect(() => {
    queueMicrotask(() => setAdmin(getPlatformSession()?.admin ?? null))
  }, [])

  const exit = useCallback((message: string) => {
    setNotice(message)
    setAdmin(null)
  }, [])

  if (admin === undefined) return <Loading />
  if (!admin) return <PlatformLogin notice={notice} onLogin={setAdmin} />
  return <PlatformDashboard admin={admin} onExit={exit} />
}
