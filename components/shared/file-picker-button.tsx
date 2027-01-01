import type { ComponentProps } from "react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Looks like a button, but the tap lands on the file input itself. Opening a
 * hidden input from code is unreliable in iPad home-screen apps.
 */
export function FilePickerButton({
  children,
  className,
  disabled,
  ...inputProps
}: Omit<ComponentProps<"input">, "type"> & { "aria-label": string }) {
  return (
    <span
      className={cn(
        buttonVariants({ variant: "outline" }),
        "relative overflow-hidden focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        disabled && "opacity-50",
        className
      )}
    >
      {children}
      <input
        {...inputProps}
        type="file"
        disabled={disabled}
        className="absolute inset-0 size-full cursor-pointer text-base opacity-0 file:h-full file:w-full file:cursor-pointer disabled:cursor-default"
      />
    </span>
  )
}
