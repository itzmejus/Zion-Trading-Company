"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ProductCard } from "@/components/stock/product-card"
import { ProductFormDialog } from "@/components/stock/product-form-dialog"
import { DeleteConfirmButton } from "@/components/shared/delete-confirm-button"
import { ProductImage } from "@/components/stock/product-image"
import { stockStatus, type StockStatus } from "@/lib/stock"
import { deleteProduct } from "@/lib/actions/products"
import { formatCurrency } from "@/lib/format"
import type { Product } from "@/lib/types/database"

const FILTERS: { value: StockStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in", label: "In stock" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
]

export function StockTable({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<StockStatus | "all">("all")

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.hsn_code.toLowerCase().includes(q)
    )
  }, [products, query])

  const counts = { all: matches.length, in: 0, low: 0, out: 0 }
  for (const product of matches) counts[stockStatus(product)]++
  const filtered = filter === "all" ? matches : matches.filter((p) => stockStatus(p) === filter)

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products or HSN code..."
          className="pl-8"
        />
      </div>

      <div role="group" aria-label="Filter by stock" className="grid grid-cols-2 gap-2 sm:flex">
        {FILTERS.map(({ value, label }) => (
          <Button
            key={value}
            type="button"
            variant={filter === value ? "default" : "outline"}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
            <span className="tabular-nums opacity-70">{counts[value]}</span>
          </Button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-md border py-8 text-center text-muted-foreground">
          No products found.
        </div>
      )}

      {/* Phone and tablet: cards (two columns on tablets) */}
      <div className="grid gap-4 md:grid-cols-2 xl:hidden">
        {filtered.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {/* Desktop: full table */}
      {filtered.length > 0 && (
        <div className="hidden rounded-md border xl:block">
          <Table className="text-sm 2xl:text-base">
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>HSN</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead className="text-right">Landing</TableHead>
                <TableHead className="text-right">Selling</TableHead>
                <TableHead className="text-right">SGST %</TableHead>
                <TableHead className="text-right">CGST %</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="min-w-40 font-medium break-words whitespace-normal">
                    <div className="flex items-center gap-3">
                      <ProductImage url={product.image_url} name={product.name} className="size-10 rounded-md" />
                      <span className="min-w-0">{product.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{product.hsn_code || "—"}</TableCell>
                  <TableCell>{product.unit}</TableCell>
                  <TableCell className="min-w-32 break-words whitespace-normal">{product.supplier_name || "—"}</TableCell>
                  <TableCell className="text-right">{formatCurrency(product.landing_cost)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(product.selling_cost)}</TableCell>
                  <TableCell className="text-right">{product.sgst_percent}%</TableCell>
                  <TableCell className="text-right">{product.cgst_percent}%</TableCell>
                  <TableCell className="text-right">{product.stock_qty}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <ProductFormDialog product={product} />
                      <DeleteConfirmButton
                        itemLabel="Product"
                        onConfirm={() => deleteProduct(product.id)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
