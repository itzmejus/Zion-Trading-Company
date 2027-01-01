"use client"

import { useState } from "react"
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

  return (
    <Popover open={open} onOpenChange={setOpen}>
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
        <Command filter={(_id, search, [name = "", hsn = ""] = []) => productSearchScore(search, name, hsn)}>
          <CommandInput placeholder="Search stock by item name..." />
          <CommandList>
            <CommandEmpty>No product found.</CommandEmpty>
            <CommandGroup>
              {products.map((product) => {
                const isUsed = unavailableIds.includes(product.id)
                const isOut = requireStock && product.stock_qty <= 0
                return (
                  <CommandItem
                    key={product.id}
                    value={product.id}
                    keywords={[product.name, product.hsn_code]}
                    disabled={isUsed || isOut}
                    onSelect={() => {
                      onSelect(product)
                      setOpen(false)
                    }}
                  >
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
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
