"use client"

import { useState } from "react"
import { Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import { ProductImage } from "@/components/stock/product-image"
import { formatCurrency } from "@/lib/format"
import type { BrochureProduct } from "@/lib/types/database"

export function BrochureProducts({ products }: { products: BrochureProduct[] }) {
  const [query, setQuery] = useState("")
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = products.filter((p) => words.every((w) => p.name.toLowerCase().includes(w)))

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products..."
          aria-label="Search products"
          className="bg-background pl-8"
        />
      </div>

      {matches.length === 0 && (
        <p className="rounded-md border bg-background py-8 text-center text-muted-foreground">
          {products.length ? "No products found." : "No products to show yet."}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
        {matches.map((product) => (
          <li
            key={product.id}
            className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-xs"
          >
            <ProductImage
              url={product.image_url}
              name={product.name}
              size={600}
              className="aspect-square size-auto w-full rounded-none border-0 border-b"
            />
            <div className="flex flex-1 flex-col justify-between gap-2 p-3 md:p-4">
              <h2 className="leading-snug font-medium break-words">{product.name}</h2>
              <p className="text-lg font-semibold break-words tabular-nums">
                {product.price > 0 ? (
                  <>
                    {formatCurrency(product.price)}
                    <span className="text-sm font-normal text-muted-foreground"> / {product.unit}</span>
                  </>
                ) : (
                  <span className="text-base font-normal text-muted-foreground">Ask for price</span>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
