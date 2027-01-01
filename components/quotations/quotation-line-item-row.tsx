"use client"

import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NumberInput } from "@/components/shared/number-input"
import { ProductPickerButton } from "@/components/shared/product-picker-button"
import { formatCurrency } from "@/lib/format"
import type { Product } from "@/lib/types/database"
import type { QuotationLineState } from "@/components/quotations/quotation-form"

export function QuotationLineItemRow({
  line,
  total,
  products,
  onChange,
  onRemove,
  canRemove,
}: {
  line: QuotationLineState
  total: number
  products: Product[]
  onChange: (patch: Partial<QuotationLineState>) => void
  onRemove: () => void
  canRemove: boolean
}) {
  function handlePickProduct(product: Product) {
    onChange({
      product_id: product.id,
      item_name: product.name,
      rate: product.selling_cost,
    })
  }

  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full min-w-0 space-y-1.5 sm:flex-1">
          <Label className="text-sm font-medium text-muted-foreground">Item</Label>
          <Input
            value={line.item_name}
            onChange={(e) => onChange({ item_name: e.target.value, product_id: null })}
            placeholder="Item name"
          />
        </div>
        <div className="flex items-center gap-2">
          <ProductPickerButton products={products} onSelect={handlePickProduct} />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            disabled={!canRemove}
            className="shrink-0"
          >
            <X className="size-4" />
            <span className="sr-only">Remove line</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-muted-foreground">Qty</Label>
          <NumberInput
            min="1"
            aria-invalid={line.qty < 1}
            value={line.qty}
            onValueChange={(qty) => onChange({ qty })}
          />
          {line.qty < 1 && (
            <p role="alert" className="text-sm text-destructive">
              Minimum is 1
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-muted-foreground">Rate</Label>
          <NumberInput
            value={line.rate}
            onValueChange={(rate) => onChange({ rate })}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-muted-foreground">Disc %</Label>
          <NumberInput
            max="100"
            value={line.discount_percent}
            onValueChange={(discount_percent) => onChange({ discount_percent })}
          />
        </div>
      </div>

      <div className="flex items-center justify-end border-t pt-2 text-base font-semibold">
        Total: {formatCurrency(total)}
      </div>
    </div>
  )
}
