"use client"

import { useState, useSyncExternalStore } from "react"
import { Copy, ExternalLink, Search } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { ProductImage } from "@/components/stock/product-image"
import {
  setAllProductsInBrochure,
  setBrochureEnabled,
  setProductInBrochure,
} from "@/lib/actions/brochure"
import { formatCurrency } from "@/lib/format"
import type { Product } from "@/lib/types/database"

export type BrochureSettingsProduct = Pick<
  Product,
  "id" | "name" | "selling_cost" | "image_url" | "in_brochure"
>

const noSubscription = () => () => {}

export function BrochureSettings({
  enabled: savedEnabled,
  companyName,
  products,
}: {
  enabled: boolean
  companyName: string
  products: BrochureSettingsProduct[]
}) {
  const origin = useSyncExternalStore(
    noSubscription,
    () => window.location.origin,
    () => ""
  )
  const url = `${origin}/brochure`

  const [enabled, setEnabled] = useState(savedEnabled)
  const [hiddenIds, setHiddenIds] = useState(
    () => new Set(products.filter((p) => !p.in_brochure).map((p) => p.id))
  )
  const [query, setQuery] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  const q = query.trim().toLowerCase()
  const matches = q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products
  const shownCount = products.filter((p) => !hiddenIds.has(p.id)).length

  /** Switches respond at once; a failed save puts them back. */
  async function save(action: () => Promise<{ error: string | null }>, undo: () => void) {
    const error = await action().then(
      (result) => result.error,
      () => "Could not save. Check your connection and try again."
    )
    if (!error) return true
    undo()
    toast.error(error)
    return false
  }

  async function toggleEnabled(next: boolean) {
    setEnabled(next)
    setIsSaving(true)
    const saved = await save(
      () => setBrochureEnabled(next),
      () => setEnabled(!next)
    )
    setIsSaving(false)
    if (saved) toast.success(next ? "Brochure is now public" : "Brochure is switched off")
  }

  function setHidden(id: string, hidden: boolean) {
    setHiddenIds((prev) => {
      const next = new Set(prev)
      if (hidden) next.add(id)
      else next.delete(id)
      return next
    })
  }

  function toggleProduct(id: string, visible: boolean) {
    setHidden(id, !visible)
    save(
      () => setProductInBrochure(id, visible),
      () => setHidden(id, visible)
    )
  }

  async function toggleAll(visible: boolean) {
    const previous = hiddenIds
    setHiddenIds(new Set(visible ? [] : products.map((p) => p.id)))
    setIsSaving(true)
    await save(
      () => setAllProductsInBrochure(visible),
      () => setHiddenIds(previous)
    )
    setIsSaving(false)
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Link copied")
    } catch {
      toast.error("Could not copy. Press and hold the link to copy it.")
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4 rounded-lg border p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label htmlFor="brochure-enabled" className="text-base">
              Public brochure
            </Label>
            <p className="text-sm text-muted-foreground">
              {enabled
                ? "On. Anyone with the link can see it, without signing in."
                : "Off. The link does not show any products."}
            </p>
          </div>
          <Switch
            id="brochure-enabled"
            checked={enabled}
            disabled={isSaving}
            onCheckedChange={toggleEnabled}
            className="after:-inset-y-3"
          />
        </div>

        {enabled && (
          <div className="space-y-3 border-t pt-4">
            <p className="text-base break-all select-all">{url}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={copyLink}>
                <Copy className="size-4" />
                Copy link
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                render={
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${companyName} - our products and prices:\n${url}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <WhatsAppIcon className="size-5 text-[#128c4a]" />
                Share
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                render={<a href="/brochure" target="_blank" rel="noopener noreferrer" />}
              >
                <ExternalLink className="size-4" />
                View
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">Products in the brochure</h3>
            <p className="text-sm text-muted-foreground">
              {shownCount} of {products.length} shown. New products are added automatically.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving || shownCount === products.length}
              onClick={() => toggleAll(true)}
            >
              Show all
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving || shownCount === 0}
              onClick={() => toggleAll(false)}
            >
              Hide all
            </Button>
          </div>
        </div>

        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products..."
            aria-label="Search brochure products"
            className="pl-8"
          />
        </div>

        {matches.length === 0 ? (
          <p className="rounded-md border py-8 text-center text-muted-foreground">
            {products.length ? "No products found." : "Add products in Stock first."}
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {matches.map((product) => (
              <li key={product.id}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 px-3 py-2">
                  <ProductImage
                    url={product.image_url}
                    name=""
                    className="size-10 rounded-md"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base break-words">{product.name}</span>
                    <span className="block text-sm text-muted-foreground">
                      {product.selling_cost > 0
                        ? formatCurrency(product.selling_cost)
                        : "No price set, shows “Ask for price”"}
                    </span>
                  </span>
                  <Switch
                    aria-label={`Show ${product.name} in brochure`}
                    checked={!hiddenIds.has(product.id)}
                    disabled={isSaving}
                    onCheckedChange={(visible) => toggleProduct(product.id, visible)}
                  />
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
