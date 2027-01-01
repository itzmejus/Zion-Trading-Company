import type { Product } from "@/lib/types/database"

/** Products with fewer units than this are flagged as low stock. */
export const LOW_STOCK_THRESHOLD = 5

export type StockStatus = "in" | "low" | "out"

export function stockStatus(product: Pick<Product, "stock_qty">): StockStatus {
  if (product.stock_qty <= 0) return "out"
  return product.stock_qty < LOW_STOCK_THRESHOLD ? "low" : "in"
}
