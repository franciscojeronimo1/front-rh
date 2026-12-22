"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { Loader2, MessageCircle, Plus, Trash2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  createMemberWorkout,
  deleteMemberWorkout,
  listMemberWorkouts,
  sendMemberWorkoutWhatsapp,
  updateMemberWorkout,
  type GymWorkoutPlan,
} from "@/lib/api/gym"

const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"] as const

interface ExerciseDraft {
  key: string
  name: string
  sets: string
  reps: string
  notes: string
}

interface DayDraft {
  name: string
  exercises: ExerciseDraft[]
}

function emptyExercise(): ExerciseDraft {
  return { key: `${Date.now()}-${Math.random()}`, name: "", sets: "3", reps: "12", notes: "" }
}

function draftsFrom(plan: GymWorkoutPlan | undefined): ExerciseDraft[] {
  if (!plan || plan.exercises.length === 0) return [emptyExercise()]
  return plan.exercises.map((exercise) => ({
    key: exercise.id,
    name: exercise.name,
    sets: exercise.sets,
    reps: exercise.reps,
    notes: exercise.notes ?? "",
  }))
}

function draftFromPlan(plan: GymWorkoutPlan | undefined): DayDraft {
  return { name: plan?.name ?? "", exercises: draftsFrom(plan) }
}

/** Um rascunho por dia, para trocar de dia sem perder o que ainda não foi salvo. */
function draftsFromPlans(plans: GymWorkoutPlan[]): Record<number, DayDraft> {
  const drafts: Record<number, DayDraft> = {}
  for (let day = 0; day <= 6; day++) {
    drafts[day] = draftFromPlan(plans.find((plan) => plan.dayOfWeek === day))
  }
  return drafts
}

function draftHasContent(draft: DayDraft | undefined): boolean {
  if (!draft) return false
  return draft.name.trim().length > 0 || draft.exercises.some((exercise) => exercise.name.trim().length > 0)
}

function downloadPdf(fileName: string, pdfBase64: string) {
  const bytes = Uint8Array.from(atob(pdfBase64), (char) => char.charCodeAt(0))
  const blob = new Blob([bytes], { type: "application/pdf" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
  return new File([blob], fileName, { type: "application/pdf" })
}

export function MemberWorkoutPanel({ memberId }: { memberId: string }) {
  const [workouts, setWorkouts] = useState<GymWorkoutPlan[]>([])
  const [drafts, setDrafts] = useState<Record<number, DayDraft>>(() => draftsFromPlans([]))
  const [day, setDay] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const [confirmDelete, setConfirmDelete] = useState(false)

  const current = workouts.find((workout) => workout.dayOfWeek === day)
  const draft = drafts[day] ?? draftFromPlan(current)
  const name = draft.name
  const exercises = draft.exercises

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const res = await listMemberWorkouts(memberId)
      setWorkouts(res.workouts)
      setDrafts(draftsFromPlans(res.workouts))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar os treinos.")
    } finally {
      setLoading(false)
    }
  }, [memberId])

  useEffect(() => {
    void load()
  }, [load])

  function updateDay(updater: (draft: DayDraft) => DayDraft) {
    setDrafts((currentDrafts) => {
      const currentDay = currentDrafts[day] ?? draftFromPlan(current)
      return { ...currentDrafts, [day]: updater(currentDay) }
    })
  }

  function updateExercise(key: string, patch: Partial<ExerciseDraft>) {
    updateDay((draft) => ({
      ...draft,
      exercises: draft.exercises.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    }))
  }

  function selectDay(nextDay: number) {
    setDay(nextDay)
  }

  async function save() {
    const clean = exercises
      .map((exercise) => ({
        name: exercise.name.trim(),
        sets: exercise.sets.trim(),
        reps: exercise.reps.trim(),
        notes: exercise.notes.trim() || null,
      }))
      .filter((exercise) => exercise.name || exercise.sets || exercise.reps)
    if (name.trim().length < 2) {
      toast.error("Informe o nome do treino.")
      return
    }
    if (clean.some((exercise) => !exercise.name || !exercise.sets || !exercise.reps)) {
      toast.error("Cada exercício precisa de nome, séries e repetições.")
      return
    }
    setSaving(true)
    try {
      if (current) {
        await updateMemberWorkout(current.id, { name: name.trim(), exercises: clean })
      } else {
        await createMemberWorkout(memberId, { dayOfWeek: day, name: name.trim(), exercises: clean })
      }
      toast.success("Treino salvo.")
      const res = await listMemberWorkouts(memberId)
      setWorkouts(res.workouts)
      setDrafts((currentDrafts) => ({
        ...currentDrafts,
        [day]: draftFromPlan(res.workouts.find((workout) => workout.dayOfWeek === day)),
      }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o treino.")
    } finally {
      setSaving(false)
    }
  }

  async function removeDay() {
    if (!current) return
    setSaving(true)
    try {
      await deleteMemberWorkout(current.id)
      toast.success("Treino removido.")
      setConfirmDelete(false)
      const res = await listMemberWorkouts(memberId)
      setWorkouts(res.workouts)
      setDrafts((currentDrafts) => ({
        ...currentDrafts,
        [day]: draftFromPlan(undefined),
      }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível remover o treino.")
    } finally {
      setSaving(false)
    }
  }

  async function sendWhatsapp() {
    setSending(true)
    try {
      const handoff = await sendMemberWorkoutWhatsapp(memberId)
      const file = downloadPdf(handoff.fileName, handoff.pdfBase64)
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: handoff.fileName, text: handoff.message })
          toast.success("Escolha o WhatsApp e confirme o envio do PDF.")
          return
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return
        }
      }
      window.open(handoff.whatsappUrl, "_blank", "noopener,noreferrer")
      toast.success("PDF baixado. Anexe o arquivo na conversa do WhatsApp e confirme o envio.")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível preparar o envio.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-lg">Treinos da semana</CardTitle>
            <CardDescription>
              Cadastre o treino de cada dia em texto.
            </CardDescription>
          </div>
          <Button type="button" onClick={() => void sendWhatsapp()} disabled={sending || loading || workouts.length === 0}>
            {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MessageCircle className="mr-2 h-4 w-4" />}
            Enviar treino por WhatsApp
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            {DAYS.map((label, index) => {
              const filled = workouts.some((workout) => workout.dayOfWeek === index) || draftHasContent(drafts[index])
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => selectDay(index)}
                  className={
                    day === index
                      ? "rounded-full bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
                      : "rounded-full border px-3 py-1.5 text-sm text-muted-foreground"
                  }
                >
                  {label}
                  {filled ? " •" : ""}
                </button>
              )
            })}
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">Carregando treinos...</p>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="workout-name">Nome do treino</Label>
                <Input
                  id="workout-name"
                  value={name}
                  onChange={(event) => updateDay((draft) => ({ ...draft, name: event.target.value }))}
                  placeholder="Treino A - Peito e Costas"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Exercícios</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => updateDay((draft) => ({ ...draft, exercises: [...draft.exercises, emptyExercise()] }))}
                  >
                    <Plus className="mr-1 h-4 w-4" /> Exercício
                  </Button>
                </div>
                {exercises.map((exercise, index) => (
                  <div key={exercise.key} className="grid gap-2 rounded-xl border p-3 md:grid-cols-[1.4fr_0.6fr_0.7fr_1.2fr_auto]">
                    <Input
                      aria-label={`Nome do exercício ${index + 1}`}
                      value={exercise.name}
                      onChange={(event) => updateExercise(exercise.key, { name: event.target.value })}
                      placeholder="Supino reto"
                    />
                    <Input
                      aria-label={`Séries do exercício ${index + 1}`}
                      value={exercise.sets}
                      onChange={(event) => updateExercise(exercise.key, { sets: event.target.value })}
                      placeholder="Séries"
                    />
                    <Input
                      aria-label={`Repetições do exercício ${index + 1}`}
                      value={exercise.reps}
                      onChange={(event) => updateExercise(exercise.key, { reps: event.target.value })}
                      placeholder="Reps"
                    />
                    <Input
                      aria-label={`Observações do exercício ${index + 1}`}
                      value={exercise.notes}
                      onChange={(event) => updateExercise(exercise.key, { notes: event.target.value })}
                      placeholder="Observações"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover exercício ${index + 1}`}
                      onClick={() =>
                        updateDay((draft) => ({
                          ...draft,
                          exercises:
                            draft.exercises.length === 1
                              ? [emptyExercise()]
                              : draft.exercises.filter((item) => item.key !== exercise.key),
                        }))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="button" onClick={() => void save()} disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Salvar treino
                </Button>
                {current ? (
                  <Button type="button" variant="outline" onClick={() => setConfirmDelete(true)} disabled={saving}>
                    Remover treino deste dia
                  </Button>
                ) : null}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Remover treino"
        description="O treino deste dia e os exercícios dele serão apagados."
        cancelLabel="Voltar"
        confirmLabel="Remover"
        onConfirm={() => void removeDay()}
        loading={saving}
        destructive
      />
    </div>
  )
}
