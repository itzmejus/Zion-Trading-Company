"use client"

import { useRef, useState, type ComponentProps } from "react"

import { Input } from "@/components/ui/input"

/** Number field that can be cleared while typing and never accepts a negative value. */
export function NumberInput({
  value,
  onValueChange,
  onBlur,
  ...props
}: Omit<ComponentProps<typeof Input>, "type" | "value" | "onChange" | "onFocus" | "onMouseUp" | "onKeyDown"> & {
  value: number
  onValueChange: (value: number) => void
}) {
  // What is being typed. `null` when not editing, so the saved value shows.
  const [draft, setDraft] = useState<string | null>(null)
  const justFocused = useRef(false)

  return (
    <Input
      min="0"
      step="0.01"
      {...props}
      type="number"
      inputMode="decimal"
      value={draft ?? value}
      // Select the old number so typing replaces it. Safari drops the selection when
      // the tap that focused the field ends, unless that is prevented.
      onFocus={(e) => {
        justFocused.current = true
        e.currentTarget.select()
      }}
      onMouseUp={(e) => {
        if (justFocused.current) e.preventDefault()
        justFocused.current = false
      }}
      onKeyDown={(e) => {
        if (["-", "+", "e", "E"].includes(e.key)) e.preventDefault()
      }}
      onChange={(e) => {
        const text = e.target.value.replace("-", "")
        setDraft(text)
        onValueChange(Number(text) || 0)
      }}
      onBlur={(e) => {
        setDraft(null)
        onBlur?.(e)
      }}
    />
  )
}
