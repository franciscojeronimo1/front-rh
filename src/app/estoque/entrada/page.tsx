"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatDecimalField } from "@/lib/money-input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Loader2, ArrowDown } from "lucide-react"
import {
  createStockEntry,
  type CreateStockEntryRequest,
} from "@/lib/api"
import { ProductCombobox } from "@/components/product-combobox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { estoqueFormLayout, estoqueRelatoriosLayout } from "@/lib/estoque/dashboard-tokens"
import type { StockMovementMode } from "@/lib/estoque/batch-movement-utils"
import {
  EntradaBatchForm,
  EstoqueSubpageHeader,
  StockMovementModeToggle,
} from "@/components/estoque"

const entrySchema = z.object({
  productId: z.string().min(1, "Produto é obrigatório"),
  quantity: z.string().refine((val) => {
    const num = parseFloat(val)
    return !isNaN(num) && num > 0
  }, "deve ser maior que 0"),
  unitPrice: z.string().refine((val) => {
    const num = parseFloat(val)
    return !isNaN(num) && num > 0
  }, "Preço unitário deve ser maior que 0"),
  supplierName: z.string().optional(),
  supplierDoc: z.string().optional(),
  invoiceNumber: z.string().optional(),
  notes: z.string().optional(),
})

type EntryFormValues = z.infer<typeof entrySchema>

export default function RegistrarEntradaPage() {
  const router = useRouter()
  const [mode, setMode] = useState<StockMovementMode>("single")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [totalPrice, setTotalPrice] = useState(0)
  const [showSupplierFields, setShowSupplierFields] = useState(false)

  const form = useForm<EntryFormValues>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      productId: "",
      quantity: "",
      unitPrice: "",
      supplierName: "",
      supplierDoc: "",
      invoiceNumber: "",
      notes: "",
    },
  })

  const quantity = form.watch("quantity")
  const unitPrice = form.watch("unitPrice")

  const handleProductSelect = (product: { averageCost?: string | null; costPrice?: string | null } | null) => {
    if (!product) {
      form.setValue("unitPrice", "")
      return
    }
    const avgCost = product.averageCost ? parseFloat(product.averageCost) : NaN
    const cost = product.costPrice ? parseFloat(product.costPrice) : NaN
    const price = !isNaN(avgCost) && avgCost > 0 ? avgCost : !isNaN(cost) && cost > 0 ? cost : 0
    form.setValue("unitPrice", price > 0 ? price.toFixed(2) : "")
  }

  useEffect(() => {
    const qty = parseFloat(quantity) || 0
    const price = parseFloat(unitPrice) || 0
    if (qty > 0 && price > 0) {
      setTotalPrice(qty * price)
    } else {
      setTotalPrice(0)
    }
  }, [quantity, unitPrice])

  const completePriceFields = () => {
    const next = formatDecimalField(form.getValues("unitPrice"))
    if (next) form.setValue("unitPrice", next)
  }

  const onSubmit = async (data: EntryFormValues) => {
    try {
      setIsSubmitting(true)
      setError("")
      const unitPrice = formatDecimalField(data.unitPrice) || data.unitPrice
      if (unitPrice) form.setValue("unitPrice", unitPrice)

      const requestData: CreateStockEntryRequest = {
        productId: data.productId,
        quantity: parseFloat(data.quantity) || 0,
        unitPrice: parseFloat(unitPrice) || 0,
        supplierName: data.supplierName || undefined,
        supplierDoc: data.supplierDoc || undefined,
        invoiceNumber: data.invoiceNumber || undefined,
        notes: data.notes || undefined,
      }

      await createStockEntry(requestData)
      toast.success("Entrada registrada com sucesso.")
      form.reset({
        productId: "",
        quantity: "",
        unitPrice: "",
        supplierName: "",
        supplierDoc: "",
        invoiceNumber: "",
        notes: "",
      })
      setShowSupplierFields(false)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao registrar entrada")
    } finally {
      setIsSubmitting(false)
    }
  }

  const isBatch = mode === "batch"

  return (
    <div className={estoqueFormLayout.page}>
      <div className={isBatch ? estoqueFormLayout.wide : estoqueFormLayout.narrow}>
        <EstoqueSubpageHeader
          title="Registrar entrada"
          subtitle={
            isBatch
              ? "Registre vários produtos em uma única compra ou recebimento"
              : "Registre uma compra ou recebimento de material"
          }
          onBack={() => router.push("/estoque")}
        />

        <StockMovementModeToggle
          value={mode}
          onChange={setMode}
          variant="entry"
          disabled={isSubmitting}
        />

        {isBatch ? (
          <EntradaBatchForm />
        ) : (
          <>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Card className={estoqueRelatoriosLayout.card}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-900">
              <ArrowDown className="h-5 w-5 text-emerald-600" />
              Entrada de estoque
            </CardTitle>
            <CardDescription>Preencha os dados da entrada de material</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={(event) => {
                  completePriceFields()
                  void form.handleSubmit(onSubmit)(event)
                }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <FormField
                    control={form.control}
                    name="productId"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Produto *</FormLabel>
                        <FormControl>
                          <ProductCombobox
                            value={field.value}
                            onChange={field.onChange}
                            onProductSelect={handleProductSelect}
                            placeholder="Digite para buscar produto..."
                          />
                        </FormControl>
                        <FormDescription>Digite o nome ou código do produto que está entrando</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantidade *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0"
                            {...field}
                            onChange={(e) => {
                              field.onChange(e)
                              const qty = parseFloat(e.target.value) || 0
                              const price = parseFloat(unitPrice) || 0
                              if (qty > 0 && price > 0) {
                                setTotalPrice(qty * price)
                              } else {
                                setTotalPrice(0)
                              }
                            }}
                          />
                        </FormControl>
                        <FormDescription>Quantidade recebida</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="unitPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preço Unitário *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0,00"
                            {...field}
                            onBlur={() => {
                              field.onBlur()
                              const next = formatDecimalField(field.value)
                              if (next) field.onChange(next)
                            }}
                            onChange={(e) => {
                              field.onChange(e)
                              const price = parseFloat(e.target.value) || 0
                              const qty = parseFloat(quantity) || 0
                              if (price > 0 && qty > 0) {
                                setTotalPrice(qty * price)
                              } else {
                                setTotalPrice(0)
                              }
                            }}
                          />
                        </FormControl>
                        <FormDescription>Preço por unidade</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="bg-muted p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Total:</span>
                    <span className="text-2xl font-bold">
                      {new Intl.NumberFormat("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      }).format(totalPrice)}
                    </span>
                  </div>
                </div>

                <Checkbox
                  id="show-supplier-fields"
                  checked={showSupplierFields}
                  onCheckedChange={(checked) => {
                    setShowSupplierFields(!!checked)
                    if (!checked) {
                      form.setValue("supplierName", "")
                      form.setValue("supplierDoc", "")
                      form.setValue("invoiceNumber", "")
                    }
                  }}
                >
                  <span className="text-sm font-medium leading-none">
                    Informar fornecedor/CNPJ ou Nota fiscal
                  </span>
                </Checkbox>

                {showSupplierFields && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="supplierName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nome do Fornecedor</FormLabel>
                            <FormControl>
                              <Input placeholder="Ex: Casa Elétrica Silva" {...field} />
                            </FormControl>
                            <FormDescription>Nome do fornecedor</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="supplierDoc"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>CNPJ/CPF do Fornecedor</FormLabel>
                            <FormControl>
                              <Input placeholder="12.345.678/0001-90" {...field} />
                            </FormControl>
                            <FormDescription>Documento do fornecedor</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="invoiceNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Número da Nota Fiscal</FormLabel>
                          <FormControl>
                            <Input placeholder="NF-001234" {...field} />
                          </FormControl>
                          <FormDescription>Número da nota fiscal (se houver)</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Observações</FormLabel>
                      <FormControl>
                        <Input placeholder="Observações adicionais..." {...field} />
                      </FormControl>
                      <FormDescription>Informações adicionais sobre a entrada</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl border-slate-200"
                    onClick={() => router.push("/estoque")}
                    disabled={isSubmitting}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Registrando...
                      </>
                    ) : (
                      <>
                        <ArrowDown className="h-4 w-4 mr-2" />
                        Registrar Entrada
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
          </>
        )}
      </div>
    </div>
  )
}


