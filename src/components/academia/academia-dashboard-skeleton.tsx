"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { academiaDashboardLayout } from "@/lib/academia/dashboard-tokens"

export function AcademiaDashboardSkeleton() {
  return (
    <div className={academiaDashboardLayout.page}>
      <div className={academiaDashboardLayout.container}>
        <Skeleton className="h-12 w-80 rounded-xl" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  )
}