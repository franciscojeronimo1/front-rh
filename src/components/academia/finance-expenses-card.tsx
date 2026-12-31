"use client"

import { useOpenFromQuery } from "@/hooks/useOpenFromQuery"
import { useCallback, useEffect, useState } from "react"
import { format, parse } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MoneyInput } from "@/components/ui/money-input"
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
  updateGymRecurringExpense,
  type GymExpense,
  type GymExpenseCategory,
  type GymRecurringExpense,
} from "@/lib/api"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"
import { GYM_EXPENSE_CATEGORIES, GYM_EXPENSE_CATEGORY_LABEL } from "@/lib/academia/expense-categories"
import { formatDateBR, formatMoney } from "@/lib/academia/format"
import { maskFinanceDisplay } from "@/hooks/useHideFinanceValues"
import { completeMoneyInput, formatMoneyInput, parseMoneyInput } from "@/lib/money-input"

type FormState = {
  amount: string
  description: string
  category: GymExpenseCategory
  paidOn: string
  recurring: boolean
}

const PREVIEW_LIMIT = 4

function defaultPaidOn(month: string) {
  const now = format(new Date(), "yyyy-MM")
  return month === now ? format(new Date(), "yyyy-MM-dd") : `${month}-01`
}

function monthTitle(ym: string) {
  const date = parse(`${ym}-01`, "yyyy-MM-dd", new Date())
  if (Number.isNaN(date.getTime())) return ym
  return format(date, "MMMM 'de' yyyy", { locale: ptBR })
}

function isActiveFixed(row: GymExpense, activeRecurringIds: Set<string>) {
  if (row.recurringActive === true) return true
  if (row.recurringActive === false) return false
  return Boolean(row.recurringExpenseId && activeRecurringIds.has(row.recurringExpenseId))
}

function ExpenseList({
  expenses,
  activeRecurringIds,
  hideValues,
  onEdit,
  onDelete,
}: {
  expenses: GymExpense[]
  activeRecurringIds: Set<string>
  hideValues: boolean
  onEdit: (row: GymExpense) => void
  onDelete: (row: GymExpense) => void
}) {
  return (
    <ul className="divide-y divide-slate-100">
      {expenses.map((row) => (
        <li key={row.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium text-slate-900">{row.description}</p>
              {isActiveFixed(row, activeRecurringIds) && (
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
              onClick={() => onEdit(row)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive"
              title="Excluir"
              onClick={() => onDelete(row)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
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
  const [allOpen, setAllOpen] = useState(false)
  const [fixasOpen, setFixasOpen] = useState(false)
  const [editing, setEditing] = useState<GymExpense | null>(null)
  const [toDelete, setToDelete] = useState<GymExpense | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [stoppingId, setStoppingId] = useState<string | null>(null)
  const [editingFixed, setEditingFixed] = useState<GymRecurringExpense | null>(null)
  const [fixedAmount, setFixedAmount] = useState("")
  const [savingFixed, setSavingFixed] = useState(false)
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

  useEffect(() => {
    setAllOpen(false)
  }, [month])

  const activeRecurringIds = new Set(recurring.map((item) => item.id))
  const preview = expenses.slice(0, PREVIEW_LIMIT)
  const expensesTotal = expenses.reduce((sum, row) => sum + row.amount, 0)
  const hasMore = expenses.length > PREVIEW_LIMIT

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

  useOpenFromQuery(true, openCreate)

  const openEdit = (row: GymExpense) => {
    setEditing(row)
    setForm({
      amount: formatMoneyInput(row.amount),
      description: row.description,
      category: row.category,
      paidOn: row.paidOn,
      recurring: false,
    })
    setOpen(true)
  }

  const parseAmount = (raw: string) => {
    const n = parseMoneyInput(raw)
    return Number.isFinite(n) ? n : 0
  }

  const submit = async () => {
    const amountText = completeMoneyInput(form.amount)
    if (amountText && amountText !== form.amount) {
      setForm((f) => ({ ...f, amount: amountText }))
    }
    const amount = parseAmount(amountText || form.amount)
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

  const openFixedEdit = (row: GymRecurringExpense) => {
    setEditingFixed(row)
    setFixedAmount(formatMoneyInput(row.amount))
  }

  const saveFixed = async () => {
    if (!editingFixed) return
    const amountText = completeMoneyInput(fixedAmount)
    if (amountText && amountText !== fixedAmount) setFixedAmount(amountText)
    const amount = parseMoneyInput(amountText || fixedAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Informe um valor válido")
      return
    }
    setSavingFixed(true)
    try {
      await updateGymRecurringExpense(editingFixed.id, { amount })
      toast.success("Valor da despesa fixa atualizado")
      setEditingFixed(null)
      await load()
      onMutate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar")
    } finally {
      setSavingFixed(false)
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
        <CardHeader className="flex flex-col gap-3 space-y-0 pb-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-base font-semibold text-slate-900">Despesas deste mês</CardTitle>
            <CardDescription className="text-slate-500">
              Aluguel, luz e outros custos pagos no mês escolhido acima. Marque &quot;Todo mês&quot; para repetir todo mês.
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
            <div className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2 rounded-xl bg-slate-50 px-3 py-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total do mês</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {maskFinanceDisplay(formatMoney(expensesTotal), hideValues)}
                  </p>
                </div>
                <p className="text-sm text-slate-600">
                  {expenses.length === 1 ? "1 despesa" : `${expenses.length} despesas`}
                </p>
              </div>
              <ExpenseList
                expenses={preview}
                activeRecurringIds={activeRecurringIds}
                hideValues={hideValues}
                onEdit={openEdit}
                onDelete={setToDelete}
              />
              {hasMore && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    Mostrando {PREVIEW_LIMIT} de {expenses.length} despesas deste mês.
                  </p>
                  <Button type="button" variant="outline" size="sm" className="h-9 rounded-lg" onClick={() => setAllOpen(true)}>
                    Ver todas
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={allOpen} onOpenChange={setAllOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Despesas de {monthTitle(month)}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {expenses.length === 1 ? "1 despesa" : `${expenses.length} despesas`} ·{" "}
            {maskFinanceDisplay(formatMoney(expensesTotal), hideValues)}
          </p>
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            {expenses.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma despesa neste mês.</p>
            ) : (
              <ExpenseList
                expenses={expenses}
                activeRecurringIds={activeRecurringIds}
                hideValues={hideValues}
                onEdit={openEdit}
                onDelete={setToDelete}
              />
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAllOpen(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar despesa" : "Nova despesa"}</DialogTitle>
          </DialogHeader>
          {editing && isActiveFixed(editing, activeRecurringIds) && (
            <p className="text-sm text-muted-foreground">
              Esta despesa é fixa. O valor salvo aqui também vale em Fixas, neste mês e nos próximos.
            </p>
          )}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="exp-amount">Valor (R$)</Label>
              <MoneyInput
                id="exp-amount"
                value={form.amount}
                onValueChange={(amount) => setForm((f) => ({ ...f, amount }))}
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
            Estas entram sozinhas em cada mês. O valor editado aqui vale para este mês e os próximos. Parar não apaga o que já foi lançado.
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
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    title="Editar valor"
                    onClick={() => openFixedEdit(r)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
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

      <Dialog open={editingFixed !== null} onOpenChange={(open) => !open && !savingFixed && setEditingFixed(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar despesa fixa</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {editingFixed?.description}. O novo valor entra neste mês e nos próximos. Meses anteriores ficam como estavam.
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="fixed-amount">Valor (R$)</Label>
            <MoneyInput id="fixed-amount" value={fixedAmount} onValueChange={setFixedAmount} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingFixed(null)} disabled={savingFixed}>
              Cancelar
            </Button>
            <Button disabled={savingFixed} onClick={() => void saveFixed()}>
              {savingFixed ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(v) => !v && !deleting && setToDelete(null)}
        title="Remover despesa"
        description={
          toDelete && isActiveFixed(toDelete, activeRecurringIds) ? (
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