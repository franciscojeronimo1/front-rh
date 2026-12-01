"use client"

import { useCallback, useEffect, useState } from "react"
import { format } from "date-fns"
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  createGymExpense,
  deleteGymExpense,
  listGymExpenses,
  listGymRecurringExpenses,
  stopGymRecurringExpense,
  updateGymExpense,
  type GymExpense,
  type GymExpenseCategory,
  type GymRecurringExpense,
} from "@/lib/api"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import { GYM_EXPENSE_CATEGORIES, GYM_EXPENSE_CATEGORY_LABEL } from "@/lib/academia/expense-categories"
import { formatDateBR, formatMoney } from "@/lib/academia/format"
import { maskFinanceDisplay } from "@/hooks/useHideFinanceValues"

type FormState = {
  amount: string
  description: string
  category: GymExpenseCategory
  paidOn: string
  recurring: boolean
}

function defaultPaidOn(month: string) {
  const now = format(new Date(), "yyyy-MM")
  return month === now ? format(new Date(), "yyyy-MM-dd") : `${month}-01`
}

export function FinanceExpensesCard({
  month,
  hideValues,
  onMutate,
}: {
  month: string
  hideValues: boolean
  onMutate: () => void
}) {
  const [expenses, setExpenses] = useState<GymExpense[]>([])
  const [recurring, setRecurring] = useState<GymRecurringExpense[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [open, setOpen] = useState(false)
  const [fixasOpen, setFixasOpen] = useState(false)
  const [editing, setEditing] = useState<GymExpense | null>(null)
  const [toDelete, setToDelete] = useState<GymExpense | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [stoppingId, setStoppingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(() => ({
    amount: "",
    description: "",
    category: "OTHER",
    paidOn: defaultPaidOn(month),
    recurring: false,
  }))

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [expRes, recRes] = await Promise.all([
        listGymExpenses(month),
        listGymRecurringExpenses().catch(() => ({ recurring: [] as GymRecurringExpense[] })),
      ])
      setExpenses(expRes.expenses)
      setRecurring(recRes.recurring)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar despesas")
    } finally {
      setLoading(false)
    }
  }, [month])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm({
      amount: "",
      description: "",
      category: "OTHER",
      paidOn: defaultPaidOn(month),
      recurring: false,
    })
    setOpen(true)
  }

  const openEdit = (row: GymExpense) => {
    setEditing(row)
    setForm({
      amount: String(row.amount).replace(".", ","),
      description: row.description,
      category: row.category,
      paidOn: row.paidOn,
      recurring: false,
    })
    setOpen(true)
  }

  const parseAmount = (raw: string) => {
    const n = Number(raw.replace(/\./g, "").replace(",", ".").trim())
    return Number.isFinite(n) ? n : 0
  }

  const submit = async () => {
    const amount = parseAmount(form.amount)
    if (amount <= 0) {
      toast.error("Informe um valor válido")
      return
    }
    if (!form.description.trim()) {
      toast.error("Descrição é obrigatória")
      return
    }
    setSaving(true)
    try {
      const payload = {
        amount,
        description: form.description.trim(),
        category: form.category,
        paidOn: form.paidOn,
      }
      if (editing) {
        await updateGymExpense(editing.id, payload)
        toast.success("Despesa atualizada")
      } else {
        await createGymExpense({ ...payload, recurring: form.recurring || undefined })
        toast.success(form.recurring ? "Despesa fixa criada" : "Despesa registrada")
      }
      setOpen(false)
      await load()
      onMutate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar")
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteGymExpense(toDelete.id)
      toast.success("Despesa removida deste mês")
      setToDelete(null)
      await load()
      onMutate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao remover")
    } finally {
      setDeleting(false)
    }
  }

  const stopFixed = async (id: string) => {
    setStoppingId(id)
    try {
      await stopGymRecurringExpense(id)
      toast.success("Não será mais lançada nos próximos meses")
      await load()
      onMutate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao desativar")
    } finally {
      setStoppingId(null)
    }
  }

  return (
    <>
      <Card className={academiaDashboardLayout.card}>
        <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-2">
          <div>
            <CardTitle className="text-base font-semibold text-slate-900">Despesas do mês</CardTitle>
            <CardDescription className="text-slate-500">
              Só o mês selecionado acima. Marque &quot;Todo mês&quot; no cadastro para aluguel e custos fixos.
            </CardDescription>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {recurring.length > 0 && (
              <Button type="button" variant="outline" size="sm" className="h-9 rounded-lg" onClick={() => setFixasOpen(true)}>
                Fixas ({recurring.length})
              </Button>
            )}
            <Button size="sm" className="h-9 rounded-lg" onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" />
              Nova despesa
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
              Carregando…
            </p>
          ) : expenses.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhuma despesa neste mês.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {expenses.map((row) => (
                <li key={row.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-slate-900">{row.description}</p>
                      {row.recurringExpenseId && (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                          Todo mês
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {GYM_EXPENSE_CATEGORY_LABEL[row.category]} · {formatDateBR(row.paidOn) || row.paidOn}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 sm:w-28 sm:text-right">
                    {maskFinanceDisplay(formatMoney(row.amount), hideValues)}
                  </p>
                  <div className="flex gap-1 sm:shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Editar"
                      onClick={() => openEdit(row)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      title="Excluir"
                      onClick={() => setToDelete(row)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar despesa" : "Nova despesa"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="exp-amount">Valor (R$)</Label>
              <Input
                id="exp-amount"
                inputMode="decimal"
                placeholder="0,00"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-desc">Descrição</Label>
              <Input
                id="exp-desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Ex.: Aluguel"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select
                value={form.category}
                onValueChange={(v) => setForm((f) => ({ ...f, category: v as GymExpenseCategory }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GYM_EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {GYM_EXPENSE_CATEGORY_LABEL[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-date">Data</Label>
              <Input
                id="exp-date"
                type="date"
                value={form.paidOn}
                onChange={(e) => setForm((f) => ({ ...f, paidOn: e.target.value }))}
              />
            </div>
            {!editing && (
              <Checkbox
                checked={form.recurring}
                onCheckedChange={(v) => setForm((f) => ({ ...f, recurring: v }))}
              >
                <span className="text-sm">Todo mês (despesa fixa)</span>
              </Checkbox>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={saving} onClick={() => void submit()}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={fixasOpen} onOpenChange={setFixasOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Despesas fixas</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Estas entram sozinhas em cada mês. Parar não apaga o que já foi lançado.
          </p>
          {recurring.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">Nenhuma despesa fixa ativa.</p>
          ) : (
            <ul className="divide-y">
              {recurring.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">{r.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {GYM_EXPENSE_CATEGORY_LABEL[r.category]} · dia {r.dayOfMonth} ·{" "}
                      {maskFinanceDisplay(formatMoney(r.amount), hideValues)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 shrink-0"
                    disabled={stoppingId === r.id}
                    onClick={() => void stopFixed(r.id)}
                  >
                    {stoppingId === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Parar"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setFixasOpen(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(v) => !v && !deleting && setToDelete(null)}
        title="Remover despesa"
        description={
          toDelete?.recurringExpenseId ? (
            <>
              Remover <strong>{toDelete.description}</strong> só deste mês? Os próximos meses
              continuam com a despesa fixa, a menos que você a pare em Fixas.
            </>
          ) : (
            <>
              Remover <strong>{toDelete?.description}</strong> deste mês?
            </>
          )
        }
        confirmLabel="Remover"
        cancelLabel="Cancelar"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </>
  )
}