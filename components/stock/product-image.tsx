import Image from "next/image"
import { Package } from "lucide-react"

import { cn } from "@/lib/utils"

export function ProductImage({
  url,
  name,
  className,
}: {
  url: string | null | undefined
  name: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted",
        className
      )}
    >
      {url ? (
        <Image
          src={url}
          alt={name}
          width={128}
          height={128}
          className="size-full object-cover"
          unoptimized
        />
      ) : (
        <Package aria-hidden="true" className="size-1/3 text-muted-foreground" />
      )}
    </div>
  )
}
