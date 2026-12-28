/**
 * Paleta e layout do painel da academia — alinhado ao dashboard de estoque.
 */
export const academiaKpiIconSurface = {
  ativos: "bg-emerald-500/10 text-emerald-600",
  risco: "bg-amber-500/10 text-amber-600",
  inativos: "bg-slate-500/10 text-slate-600",
  novos: "bg-blue-500/10 text-blue-600",
  receita: "bg-emerald-500/10 text-emerald-600",
  aberto: "bg-blue-500/10 text-blue-600",
  atraso: "bg-red-500/10 text-red-600",
  presencas: "bg-primary/10 text-primary",
  despesas: "bg-orange-500/10 text-orange-700",
  resultado: "bg-violet-500/10 text-violet-700",
} as const

export type AcademiaKpiTone = keyof typeof academiaKpiIconSurface

export const academiaQuickActionTone = {
  primary: { circle: "bg-primary/12 text-primary" },
  emerald: { circle: "bg-emerald-500/12 text-emerald-600" },
  blue: { circle: "bg-blue-500/12 text-blue-600" },
  slate: { circle: "bg-slate-500/12 text-slate-600" },
} as const

export type AcademiaQuickActionTone = keyof typeof academiaQuickActionTone

export const academiaDashboardLayout = {
  page: "min-h-screen bg-slate-50/90 p-4 sm:p-6 md:p-8",
  container: "mx-auto max-w-7xl space-y-5 md:space-y-8",
  card: "rounded-2xl border-0 bg-white shadow-md shadow-slate-200/60",
  cardInteractive:
    "rounded-2xl border-0 bg-white shadow-md shadow-slate-200/50 transition-all hover:-translate-y-0.5 hover:shadow-lg",
  sectionLabel: "text-xs font-semibold uppercase tracking-wider text-slate-400",
  panelTitle: "text-base font-semibold text-slate-900",
  panelDescription: "text-sm text-slate-500",
} as const

export const academiaAlertAccent = {
  info: "border-l-blue-500 bg-white",
  warning: "border-l-amber-500 bg-white",
  danger: "border-l-red-500 bg-white",
} as const