"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { errorMessage, platformApi, type DeletionPreview, type PlatformClient } from "@/lib/api/platform"
import { CodeInput, ErrorAlert, Loading } from "./shared"

export function DeleteClientDialog({
  client,
  onClose,
  onDeleted,
  onSessionError,
}: {
  client: PlatformClient
  onClose: () => void
  onDeleted: () => void
  onSessionError: (error: unknown) => boolean
}) {
  const [preview, setPreview] = useState<DeletionPreview | null>(null)
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    platformApi
      .deletionPreview(client.id)
      .then((data) => active && setPreview(data))
      .catch((err) => active && !onSessionError(err) && setError(errorMessage(err)))
    return () => {
      active = false
    }
  }, [client.id, onSessionError])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setDeleting(true)
    try {
      await platformApi.deleteClient(client.id, name, code)
      onDeleted()
    } catch (err) {
      if (!onSessionError(err)) setError(errorMessage(err))
      setCode("")
      setDeleting(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !deleting && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="break-words pr-6">Excluir {client.name}?</DialogTitle>
          <DialogDescription>Todos os dados desta empresa serão apagados para sempre. Não dá para desfazer.</DialogDescription>
        </DialogHeader>

        {!preview ? (
          error ? <ErrorAlert message={error} /> : <Loading />
        ) : (
          <>
            {preview.items.length > 0 && (
              <dl className="divide-y rounded-lg border text-sm">
                {preview.items.map((item) => (
                  <div key={item.label} className="flex justify-between px-3 py-2">
                    <dt className="text-muted-foreground">{item.label}</dt>
                    <dd className="font-medium">{item.count.toLocaleString("pt-BR")}</dd>
                  </div>
                ))}
              </dl>
            )}
            {preview.blockedReason ? (
              <ErrorAlert message={preview.blockedReason} />
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="confirm-name" className="block leading-snug">
                    Digite <strong className="break-words">{client.name}</strong> para confirmar
                  </Label>
                  <Input id="confirm-name" className="h-11" autoComplete="off" required disabled={deleting} value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <CodeInput value={code} onChange={setCode} disabled={deleting} />
                <ErrorAlert message={error} />
                <Button
                  type="submit"
                  variant="destructive"
                  className="h-11 w-full"
                  disabled={deleting || name.trim() !== client.name.trim() || code.length !== 6}
                >
                  {deleting && <Loader2 className="animate-spin" />}
                  Excluir definitivamente
                </Button>
              </form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
