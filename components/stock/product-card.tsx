import { Badge } from "@/components/ui/badge"
import { ProductFormDialog } from "@/components/stock/product-form-dialog"
import { DeleteConfirmButton } from "@/components/shared/delete-confirm-button"
import { ProductImage } from "@/components/stock/product-image"
import { deleteProduct } from "@/lib/actions/products"
import { formatCurrency } from "@/lib/format"
import { stockStatus } from "@/lib/stock"
import { cn } from "@/lib/utils"
import type { Product } from "@/lib/types/database"

function StockBadge({ product }: { product: Product }) {
  const status = stockStatus(product)
  const isOut = status === "out"
  const isLow = status === "low"

  return (
    <Badge
      variant="outline"
      className={cn(
        "h-7 shrink-0 px-2.5 text-sm",
        isOut && "border-red-200 bg-red-50 text-red-700",
        isLow && "border-amber-200 bg-amber-50 text-amber-800",
        !isOut && !isLow && "border-emerald-200 bg-emerald-50 text-emerald-700"
      )}
    >
      {isOut ? "Out of stock" : `${product.stock_qty} ${product.unit}${isLow ? " · Low" : ""}`}
    </Badge>
  )
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="flex min-w-0 flex-col rounded-xl border bg-card shadow-xs">
      <div className="flex items-start gap-3 p-4">
        <ProductImage url={product.image_url} name={product.name} />
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="leading-snug font-semibold break-words">{product.name}</h2>
          <p className="text-sm break-words text-muted-foreground">
            {product.supplier_name || "No supplier"}
          </p>
        </div>
        <StockBadge product={product} />
      </div>

      <dl className="mx-4 mt-auto grid grid-cols-2 rounded-lg bg-muted/60">
        <div className="min-w-0 p-3">
          <dt className="text-xs text-muted-foreground">Selling price</dt>
          <dd className="text-lg font-semibold break-words tabular-nums">
            {formatCurrency(product.selling_cost)}
          </dd>
        </div>
        <div className="min-w-0 border-l p-3">
          <dt className="text-xs text-muted-foreground">Landing cost</dt>
          <dd className="text-lg break-words text-muted-foreground tabular-nums">
            {formatCurrency(product.landing_cost)}
          </dd>
        </div>
      </dl>

      <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
        <div className="min-w-0 text-sm text-muted-foreground">
          <p className="break-words">HSN {product.hsn_code || "—"}</p>
          <p>
            SGST {product.sgst_percent}% · CGST {product.cgst_percent}%
          </p>
        </div>
        <div className="flex shrink-0">
          <ProductFormDialog product={product} />
          <DeleteConfirmButton itemLabel="Product" onConfirm={() => deleteProduct(product.id)} />
        </div>
      </div>
    </article>
  )
}
