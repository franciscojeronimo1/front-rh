"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import * as Dialog from "@radix-ui/react-dialog"
import { ArrowLeft, ArrowRight, ChevronRight, Minimize2, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useIsAdmin } from "@/hooks/useIsAdmin"
import { SCROLL_TO_HASH_EVENT } from "@/hooks/useScrollToHash"
import { HELP_CATEGORIES, helpPageKey, searchTopics, topicHref, topicsFor, type HelpTopic } from "@/lib/academia/help-topics"
import { cn } from "@/lib/utils"

const MINIMIZED_KEY = "cgs-help-minimized"
const listeners = new Set<() => void>()
let minimizedCache: boolean | null = null

function readMinimized() {
  if (minimizedCache === null) {
    try {
      minimizedCache = localStorage.getItem(MINIMIZED_KEY) === "1"
    } catch {
      minimizedCache = false
    }
  }
  return minimizedCache
}

function setMinimized(value: boolean) {
  minimizedCache = value
  try {
    localStorage.setItem(MINIMIZED_KEY, value ? "1" : "0")
  } catch {
    /* segue só em memória */
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function Mascot({ size, className }: { size: number; className?: string }) {
  return <Image src="/mascote-ajuda.svg" alt="" width={size} height={size} unoptimized className={cn("shrink-0", className)} />
}

function TopicList({ title, topics, onSelect }: { title?: string; topics: HelpTopic[]; onSelect: (t: HelpTopic) => void }) {
  if (topics.length === 0) return null
  return (
    <section className="mb-4 last:mb-0">
      {title && <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>}
      <ul>
        {topics.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => onSelect(t)}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              {t.question}
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Mascote de ajuda da academia: flutuante no computador e no topo em telas menores. */
export function HelpMascot({ variant }: { variant: "floating" | "header" }) {
  const pathname = usePathname()
  const isAdmin = useIsAdmin()
  const minimized = useSyncExternalStore(subscribe, readMinimized, () => false)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<HelpTopic | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const navigating = useRef(false)

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 })
    if (selected) backRef.current?.focus()
  }, [selected])

  const topics = topicsFor(isAdmin)
  const page = helpPageKey(pathname)
  const searching = query.trim() !== ""
  const results = searching ? searchTopics(topics, query) : []
  const here = topics.filter((t) => t.pages.includes(page))
  const href = selected ? topicHref(selected, pathname) : undefined
  const floating = variant === "floating"
  const small = floating && minimized

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (next) {
      navigating.current = false
      setQuery("")
      setSelected(null)
    }
  }

  const follow = (target: string) => {
    navigating.current = true
    setOpen(false)
    const [path, hash] = target.split("#")
    if (hash && path === pathname) {
      // Espera o painel fechar e liberar a rolagem.
      setTimeout(() => window.dispatchEvent(new CustomEvent(SCROLL_TO_HASH_EVENT, { detail: hash })), 250)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        {floating ? (
          <button
            type="button"
            aria-label="Ajuda"
            title="Ajuda"
            className={cn(
              "group fixed bottom-5 right-5 z-30 hidden cursor-pointer items-center gap-1 rounded-full border bg-white font-semibold text-primary shadow-lg transition-shadow hover:shadow-xl focus-visible:outline-2 focus-visible:outline-primary lg:flex",
              small ? "p-1 opacity-80 hover:opacity-100" : "py-1 pl-2 pr-5"
            )}
          >
            <Mascot size={small ? 36 : 52} className="motion-safe:transition-transform motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110" />
            {!small && <span>Ajuda</span>}
          </button>
        ) : (
          <button
            type="button"
            aria-label="Ajuda"
            title="Ajuda"
            className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-accent lg:hidden"
          >
            <Mascot size={36} />
          </button>
        )}
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 lg:bg-transparent" />
        <Dialog.Content
          ref={contentRef}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            // No celular, focar a busca abriria o teclado por cima das opções.
            const target = floating ? contentRef.current?.querySelector("input") : contentRef.current
            target?.focus()
          }}
          onCloseAutoFocus={(e) => {
            if (navigating.current) e.preventDefault()
          }}
          className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col overflow-hidden rounded-t-2xl border bg-background pb-[env(safe-area-inset-bottom)] shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 lg:inset-x-auto lg:bottom-5 lg:right-5 lg:h-[min(600px,calc(100dvh-2.5rem))] lg:w-[400px] lg:rounded-2xl lg:pb-0"
        >
          <div className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white">
              <Mascot size={48} />
            </span>
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-semibold">Precisa de uma força?</Dialog.Title>
              <Dialog.Description className="text-sm text-primary-foreground/85">
                Escolha uma dúvida ou busque o que procura.
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label="Fechar ajuda" className="cursor-pointer rounded-md p-2 hover:bg-white/15">
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>

          {!selected && (
            <div className="relative border-b p-3">
              <Search className="pointer-events-none absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && results[0]) setSelected(results[0])
                }}
                placeholder="Ex.: cadastrar aluno, pix..."
                aria-label="Buscar ajuda"
                className="pl-9"
              />
            </div>
          )}

          <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
            {selected ? (
              <div className="space-y-4 p-1">
                <button
                  ref={backRef}
                  type="button"
                  onClick={() => {
                    setSelected(null)
                    contentRef.current?.focus()
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded text-sm text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden /> Voltar
                </button>
                <h3 className="text-lg font-semibold leading-snug">{selected.question}</h3>
                <p className="text-sm leading-relaxed">{selected.answer}</p>
                {selected.steps && (
                  <ol className="space-y-2.5">
                    {selected.steps.map((step, i) => (
                      <li key={step} className="flex gap-2.5 text-sm leading-relaxed">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                )}
                {href && (
                  <Button asChild className="w-full">
                    <Link href={href} onClick={() => follow(href)}>
                      {selected.linkLabel ?? "Me leva lá"} <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
                    </Link>
                  </Button>
                )}
              </div>
            ) : searching ? (
              results.length > 0 ? (
                <TopicList topics={results} onSelect={setSelected} />
              ) : (
                <div className="space-y-3 px-4 py-8 text-center text-sm text-muted-foreground">
                  <p>Não encontrei nada para “{query.trim()}”. Tente uma palavra só, como “plano”.</p>
                  <Button variant="outline" size="sm" onClick={() => setQuery("")}>
                    Ver todas as dúvidas
                  </Button>
                </div>
              )
            ) : (
              <>
                <TopicList title="Nesta tela" topics={here} onSelect={setSelected} />
                {HELP_CATEGORIES.map((c) => (
                  <TopicList
                    key={c}
                    title={c}
                    topics={topics.filter((t) => t.category === c && !here.includes(t))}
                    onSelect={setSelected}
                  />
                ))}
              </>
            )}
          </div>

          {floating && (
            <button
              type="button"
              onClick={() => {
                setMinimized(!minimized)
                setOpen(false)
              }}
              className="flex cursor-pointer items-center justify-center gap-1.5 border-t py-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden />
              {minimized ? "Mostrar o mascote maior" : "Diminuir o mascote"}
            </button>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
