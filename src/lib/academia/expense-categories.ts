import type { GymExpenseCategory } from "@/lib/api"

export const GYM_EXPENSE_CATEGORY_LABEL: Record<GymExpenseCategory, string> = {
  RENT: "Aluguel",
  PAYROLL: "Folha / salários",
  UTILITIES: "Contas (luz, água, internet)",
  EQUIPMENT: "Equipamentos",
  MAINTENANCE: "Manutenção",
  SUPPLIES: "Material / suprimentos",
  MARKETING: "Marketing",
  TAXES: "Impostos / taxas",
  OTHER: "Outros",
}

export const GYM_EXPENSE_CATEGORIES = Object.keys(GYM_EXPENSE_CATEGORY_LABEL) as GymExpenseCategory[]