"use client"

import { useMemo, useState } from "react"
import { PackageSearch } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { MAX_PICKER_RESULTS, MoreResultsNote, pickerListHeight } from "@/components/shared/picker-list"
import { ProductImage } from "@/components/stock/product-image"
import { formatCurrency } from "@/lib/format"
import { productSearchScore } from "@/lib/bill-lines"
import type { Product } from "@/lib/types/database"

export function ProductPickerButton({
  products,
  onSelect,
  unavailableIds = [],
  requireStock = false,
}: {
  products: Product[]
  onSelect: (product: Product) => void
  /** Products already used elsewhere, shown but not selectable. */
  unavailableIds?: string[]
  /** Also prevents picking products with no stock left. */
  requireStock?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const matches = useMemo(() => {
    if (!query.trim()) return products
    return products
      .map((product) => ({ product, score: productSearchScore(query, product.name, product.hsn_code) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ product }) => product)
  }, [products, query])

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) setQuery("")
    setOpen(nextOpen)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="shrink-0 gap-1.5"
            aria-label="Pick an item from stock"
            title="Pick an item from stock"
          />
        }
      >
        <PackageSearch className="size-4" />
        <span className="hidden sm:inline">From stock</span>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search stock by item name..."
            value={query}
            onValueChange={setQuery}
          />
          <CommandList style={{ height: pickerListHeight(products.length, 4) }}>
            <CommandEmpty>No product found.</CommandEmpty>
            <CommandGroup>
              {matches.slice(0, MAX_PICKER_RESULTS).map((product) => {
                const isUsed = unavailableIds.includes(product.id)
                const isOut = requireStock && product.stock_qty <= 0
                return (
                  <CommandItem
                    key={product.id}
                    value={product.id}
                    disabled={isUsed || isOut}
                    onSelect={() => {
                      onSelect(product)
                      setOpen(false)
                    }}
                  >
                    {product.image_url && (
                      <ProductImage url={product.image_url} name="" className="size-10 rounded-md" />
                    )}
                    <div className="min-w-0">
                      <p className="break-words">{product.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatCurrency(product.selling_cost)} ·{" "}
                        {isUsed
                          ? "Already on this bill"
                          : product.stock_qty <= 0
                            ? "Out of stock"
                            : `${product.stock_qty} ${product.unit} available`}
                      </p>
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
            <MoreResultsNote total={matches.length} />
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
