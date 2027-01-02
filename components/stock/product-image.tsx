import Image from "next/image"
import { Package } from "lucide-react"

import { cn } from "@/lib/utils"

export function ProductImage({
  url,
  name,
  className,
  size = 128,
}: {
  url: string | null | undefined
  name: string
  className?: string
  size?: number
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
          width={size}
          height={size}
          className="size-full object-cover"
          unoptimized
        />
      ) : (
        <Package aria-hidden="true" className="size-1/3 max-h-10 max-w-10 text-muted-foreground" />
      )}
    </div>
  )
}
