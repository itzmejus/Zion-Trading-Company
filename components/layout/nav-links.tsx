"use client"

import Link, { useLinkStatus } from "next/link"
import { usePathname } from "next/navigation"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { navItems } from "@/components/layout/nav-items"

function LinkPendingSpinner() {
  const { pending } = useLinkStatus()
  return <Spinner className={cn("ml-auto shrink-0", !pending && "invisible")} />
}

export function NavLinks({ onNavigate }: { onNavigate?: (href: string) => void }) {
  const pathname = usePathname()

  return (
    <nav className="flex flex-col gap-1">
      {navItems.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`)
        const Icon = item.icon

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => onNavigate?.(item.href)}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-3 text-base font-medium transition-colors",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <Icon className="size-5 shrink-0" />
            {item.label}
            <LinkPendingSpinner />
          </Link>
        )
      })}
    </nav>
  )
}
