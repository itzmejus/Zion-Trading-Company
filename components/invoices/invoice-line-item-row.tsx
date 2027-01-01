"use client"

import { PackageCheck, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ProductPickerButton } from "@/components/shared/product-picker-button"
import { formatCurrency } from "@/lib/format"
import { selectOnFocus } from "@/lib/utils"
import type { LineItemComputed } from "@/lib/gst"
import type { Product } from "@/lib/types/database"
import type { InvoiceLineState } from "@/components/invoices/invoice-form"

export function InvoiceLineItemRow({
  line,
  calc,
  products,
  linkedProduct,
  usedProductIds,
  onPickProduct,
  onNameBlur,
  sameState,
  onChange,
  onRemove,
  canRemove,
}: {
  line: InvoiceLineState
  calc: LineItemComputed
  products: Product[]
  linkedProduct: Product | undefined
  usedProductIds: string[]
  onPickProduct: (product: Product) => void
  onNameBlur: () => void
  sameState: boolean
  onChange: (patch: Partial<InvoiceLineState>) => void
  onRemove: () => void
  canRemove: boolean
}) {
  const exceedsStock = !!linkedProduct && line.qty > linkedProduct.stock_qty

  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full min-w-0 space-y-1.5 sm:flex-1">
          <Label className="text-sm font-medium text-muted-foreground">Item</Label>
          <Input
            value={line.item_name}
            onChange={(e) => onChange({ item_name: e.target.value })}
            onBlur={onNameBlur}
            placeholder="Item name"
          />
        </div>
        <div className="flex items-center gap-2">
          <ProductPickerButton
            products={products}
            onSelect={onPickProduct}
            unavailableIds={usedProductIds}
            requireStock
          />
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

      {linkedProduct ? (
        <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <PackageCheck aria-hidden="true" className="size-4 shrink-0 text-emerald-700" />
          <span>
            From stock: {linkedProduct.name} · {linkedProduct.stock_qty} {linkedProduct.unit} available
          </span>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="px-2 text-muted-foreground underline pointer-coarse:h-11"
            onClick={() => onChange({ product_id: null, item_name: "" })}
          >
            Change
          </Button>
        </div>
      ) : (
        line.item_name.trim() && (
          <p className="text-sm text-amber-700">
            Not linked to stock, so stock will not change. Use &ldquo;From stock&rdquo; to link it.
          </p>
        )
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-muted-foreground">HSN</Label>
          <Input value={line.hsn_code} onChange={(e) => onChange({ hsn_code: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-muted-foreground">Qty</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={line.qty}
            max={linkedProduct?.stock_qty}
            aria-invalid={exceedsStock}
            onFocus={selectOnFocus}
            onChange={(e) => onChange({ qty: e.target.valueAsNumber || 0 })}
          />
          {exceedsStock && (
            <p role="alert" className="text-sm text-destructive">
              Only {linkedProduct.stock_qty} in stock
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-muted-foreground">Rate</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={line.rate}
            onFocus={selectOnFocus}
            onChange={(e) => onChange({ rate: e.target.valueAsNumber || 0 })}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-muted-foreground">Disc %</Label>
          <Input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={line.discount_percent}
            onFocus={selectOnFocus}
            onChange={(e) => onChange({ discount_percent: e.target.valueAsNumber || 0 })}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-muted-foreground">SGST %</Label>
          <Input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={line.sgst_percent}
            onFocus={selectOnFocus}
            onChange={(e) => onChange({ sgst_percent: e.target.valueAsNumber || 0 })}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-muted-foreground">CGST %</Label>
          <Input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={line.cgst_percent}
            onFocus={selectOnFocus}
            onChange={(e) => onChange({ cgst_percent: e.target.valueAsNumber || 0 })}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t pt-2 text-base">
        <span className="text-muted-foreground">Gross: {formatCurrency(calc.gross)}</span>
        {sameState ? (
          <span className="text-muted-foreground">
            CGST {formatCurrency(calc.cgstAmount)} · SGST {formatCurrency(calc.sgstAmount)}
          </span>
        ) : (
          <span className="text-muted-foreground">IGST {formatCurrency(calc.igstAmount)}</span>
        )}
        <span className="font-semibold">Total: {formatCurrency(calc.total)}</span>
      </div>
    </div>
  )
}
