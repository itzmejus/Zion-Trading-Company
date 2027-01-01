import type { ComponentProps } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

/**
 * Save button that appears only once there is something to save. Its space is
 * kept, so the form does not jump when it appears.
 */
export function SaveButton({
  isChanged,
  isSaving,
  children,
  className,
  size = "lg",
  ...props
}: ComponentProps<typeof Button> & { isChanged: boolean; isSaving: boolean }) {
  return (
    <Button
      size={size}
      {...props}
      disabled={isSaving || !isChanged}
      className={cn("w-full sm:w-auto", !isChanged && !isSaving && "invisible", className)}
    >
      {isSaving && <Spinner />}
      {isSaving ? "Saving..." : children}
    </Button>
  )
}
