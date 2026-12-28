"use client"

import { useEffect, useState } from "react"
import { Download, Share, X } from "lucide-react"
import { Button } from "@/components/ui/button"

const DISMISS_KEY = "cgs-install-dismissed"

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  )
}

function isIos() {
  const ua = navigator.userAgent
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
}

export function PwaInstallBanner({ aboveNav = false }: { aboveNav?: boolean }) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null)
  const [iosHint, setIosHint] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isStandalone() || sessionStorage.getItem(DISMISS_KEY) === "1") return

    if (isIos()) {
      const handle = window.setTimeout(() => {
        setIosHint(true)
        setVisible(true)
      }, 0)
      return () => window.clearTimeout(handle)
    }

    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as InstallPromptEvent)
      setVisible(true)
    }
    window.addEventListener("beforeinstallprompt", onPrompt)
    return () => window.removeEventListener("beforeinstallprompt", onPrompt)
  }, [])

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, "1")
    setVisible(false)
  }

  const install = async () => {
    if (!promptEvent) return
    await promptEvent.prompt()
    await promptEvent.userChoice
    setPromptEvent(null)
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      className={
        aboveNav
          ? "fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 lg:hidden"
          : "fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40"
      }
    >
      <div className="rounded-2xl border bg-white p-3 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {iosHint ? <Share className="h-5 w-5" /> : <Download className="h-5 w-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">Instalar no celular</p>
            <p className="mt-0.5 text-xs leading-snug text-slate-600">
              {iosHint
                ? "No iPhone, toque em Compartilhar e depois em Adicionar à Tela de Início."
                : "Deixe o Sistema CGS salvo na tela inicial, como um aplicativo."}
            </p>
            {!iosHint && promptEvent ? (
              <Button type="button" size="sm" className="mt-2 h-9 rounded-lg" onClick={() => void install()}>
                Instalar aplicativo
              </Button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fechar aviso de instalação"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
