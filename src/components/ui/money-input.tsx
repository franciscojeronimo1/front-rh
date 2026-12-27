"use client"

import type { ComponentProps } from "react"
import { Input } from "@/components/ui/input"
import { completeMoneyInput, sanitizeMoneyTyping } from "@/lib/money-input"

type MoneyInputProps = Omit<ComponentProps<typeof Input>, "type" | "value" | "onChange" | "inputMode"> & {
  value: string
  onValueChange: (value: string) => void
}

export function MoneyInput({ value, onValueChange, onBlur, placeholder = "0,00", ...props }: MoneyInputProps) {
  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      placeholder={placeholder}
      value={value}
      onChange={(event) => onValueChange(sanitizeMoneyTyping(event.target.value))}
      onBlur={(event) => {
        const raw = event.target.value
        if (raw.trim()) onValueChange(completeMoneyInput(raw))
        onBlur?.(event)
      }}
    />
  )
}
