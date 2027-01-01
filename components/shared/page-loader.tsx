import { Spinner } from "@/components/ui/spinner"

export function PageLoader() {
  return (
    <div
      role="status"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted-foreground"
    >
      <Spinner className="size-8" />
      <p className="text-base">Loading...</p>
    </div>
  )
}
