"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { SaveButton } from "@/components/shared/save-button"
import { CustomerCombobox } from "@/components/shared/customer-combobox"
import { InvoiceLineItemRow } from "@/components/invoices/invoice-line-item-row"
import { createInvoice } from "@/lib/actions/invoices"
import { findRepeatedItem, repeatedItemMessage, normalizeName } from "@/lib/bill-lines"
import { computeLineItem, computeDocumentTotals } from "@/lib/gst"
import { formatCurrency } from "@/lib/format"
import type { CompanyProfile, Customer, Product } from "@/lib/types/database"
import type { BillType } from "@/lib/types/database"

export interface InvoiceLineState {
  key: string
  product_id: string | null
  item_name: string
  hsn_code: string
  qty: number
  rate: number
  discount_percent: number
  sgst_percent: number
  cgst_percent: number
}

function emptyLine(): InvoiceLineState {
  return {
    key: crypto.randomUUID(),
    product_id: null,
    item_name: "",
    hsn_code: "",
    qty: 1,
    rate: 0,
    discount_percent: 0,
    sgst_percent: 9,
    cgst_percent: 9,
  }
}

/** Whether anything has been filled in on a line. */
function isLineEdited(line: InvoiceLineState) {
  const { key, ...blank } = emptyLine()
  return JSON.stringify({ ...blank, key }) !== JSON.stringify({ ...blank, ...line, key })
}

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function InvoiceForm({
  customers,
  products,
  companyProfile,
}: {
  customers: Customer[]
  products: Product[]
  companyProfile: CompanyProfile
}) {
  const [customerId, setCustomerId] = useState<string | undefined>()
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [invoiceDate, setInvoiceDate] = useState(todayISO)
  const [initialDate] = useState(invoiceDate)
  const [billType, setBillType] = useState<BillType>("cash")
  const [notes, setNotes] = useState("")
  const [lines, setLines] = useState<InvoiceLineState[]>([emptyLine()])
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])
  const usedProductIds = lines.flatMap((l) => (l.product_id ? [l.product_id] : []))

  const sameState =
    !!companyProfile.state &&
    !!selectedCustomer?.state &&
    companyProfile.state === selectedCustomer.state

  const computed = useMemo(
    () =>
      lines.map((line) => ({
        line,
        calc: computeLineItem(
          {
            qty: line.qty,
            rate: line.rate,
            discountPercent: line.discount_percent,
            sgstPercent: line.sgst_percent,
            cgstPercent: line.cgst_percent,
          },
          sameState
        ),
      })),
    [lines, sameState]
  )

  const totals = useMemo(
    () =>
      computeDocumentTotals(
        computed.map(({ line, calc }) => ({
          qty: line.qty,
          rate: line.rate,
          discountPercent: line.discount_percent,
          sgstPercent: line.sgst_percent,
          cgstPercent: line.cgst_percent,
          ...calc,
        }))
      ),
    [computed]
  )

  const isChanged =
    !!customerId ||
    !!notes ||
    invoiceDate !== initialDate ||
    billType !== "cash" ||
    lines.length > 1 ||
    lines.some(isLineEdited)

  function updateLine(key: string, patch: Partial<InvoiceLineState>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)))
  }

  function pickProduct(key: string, product: Product) {
    updateLine(key, {
      product_id: product.id,
      item_name: product.name,
      hsn_code: product.hsn_code,
      rate: product.selling_cost,
      sgst_percent: product.sgst_percent,
      cgst_percent: product.cgst_percent,
    })
  }

  /** A typed name that exactly matches one stock product is linked to it. */
  function linkTypedName(line: InvoiceLineState) {
    if (line.product_id || !line.item_name.trim()) return
    const matches = products.filter((p) => normalizeName(p.name) === normalizeName(line.item_name))
    if (matches.length === 1 && !usedProductIds.includes(matches[0].id)) {
      pickProduct(line.key, matches[0])
    }
  }

  function removeLine(key: string) {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev))
  }

  async function handleSubmit() {
    if (!customerId) {
      toast.error("Select a company to bill")
      return
    }
    if (lines.some((l) => !l.item_name.trim())) {
      toast.error("Every line needs an item name")
      return
    }

    if (lines.some((l) => l.qty < 1)) {
      toast.error("Every line needs a quantity of 1 or more")
      return
    }
    const repeated = findRepeatedItem(lines)
    if (repeated) {
      toast.error(repeatedItemMessage(repeated))
      return
    }
    for (const line of lines) {
      const product = line.product_id ? productById.get(line.product_id) : undefined
      if (product && line.qty > product.stock_qty) {
        toast.error(`Only ${product.stock_qty} ${product.unit} of "${product.name}" in stock`)
        return
      }
    }

    setIsSaving(true)
    const result = await createInvoice({
      customer_id: customerId,
      invoice_date: invoiceDate,
      bill_type: billType,
      notes,
      items: lines.map((l) => ({
        product_id: l.product_id,
        item_name: l.item_name,
        hsn_code: l.hsn_code,
        qty: l.qty,
        rate: l.rate,
        discount_percent: l.discount_percent,
        sgst_percent: l.sgst_percent,
        cgst_percent: l.cgst_percent,
      })),
    })
    setIsSaving(false)

    if (result?.error) {
      toast.error(result.error)
      router.refresh() // stock may have changed on another device
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{companyProfile.company_name}</CardTitle>
        </CardHeader>
        <CardContent className="text-base text-muted-foreground">
          {[companyProfile.address, companyProfile.city, companyProfile.state, companyProfile.pincode]
            .filter(Boolean)
            .join(", ") || "Add your address in Settings"}
          {companyProfile.gstin && <div>GSTIN: {companyProfile.gstin}</div>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bill details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0 space-y-1.5 sm:col-span-2">
            <Label>Bill to</Label>
            <CustomerCombobox
              customers={customers}
              value={customerId}
              onChange={(customer) => {
                setCustomerId(customer.id)
                setSelectedCustomer(customer)
              }}
            />
            {selectedCustomer && (
              <p className="text-base text-muted-foreground">
                {[selectedCustomer.address, selectedCustomer.city, selectedCustomer.state, selectedCustomer.pincode]
                  .filter(Boolean)
                  .join(", ")}
                {selectedCustomer.gstin && <> · GSTIN: {selectedCustomer.gstin}</>}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Bill date</Label>
            <Input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Bill type</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={billType === "cash" ? "default" : "outline"}
                onClick={() => setBillType("cash")}
                className="flex-1"
              >
                Cash
              </Button>
              <Button
                type="button"
                variant={billType === "credit" ? "default" : "outline"}
                onClick={() => setBillType("credit")}
                className="flex-1"
              >
                Credit
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {computed.map(({ line, calc }) => (
              <InvoiceLineItemRow
                key={line.key}
                line={line}
                calc={calc}
                products={products}
                linkedProduct={line.product_id ? productById.get(line.product_id) : undefined}
                usedProductIds={usedProductIds}
                onPickProduct={(product) => pickProduct(line.key, product)}
                onNameBlur={() => linkTypedName(line)}
                sameState={sameState}
                onChange={(patch) => updateLine(line.key, patch)}
                onRemove={() => removeLine(line.key)}
                canRemove={lines.length > 1}
              />
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setLines((prev) => [...prev, emptyLine()])}
          >
            <Plus className="size-4" />
            Add line
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="ml-auto w-full max-w-sm space-y-2 pt-6 text-base">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatCurrency(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Discount</span>
            <span>- {formatCurrency(totals.discountTotal)}</span>
          </div>
          {sameState ? (
            <>
              <div className="flex justify-between">
                <span className="text-muted-foreground">CGST</span>
                <span>{formatCurrency(totals.cgstTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">SGST</span>
                <span>{formatCurrency(totals.sgstTotal)}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between">
              <span className="text-muted-foreground">IGST</span>
              <span>{formatCurrency(totals.igstTotal)}</span>
            </div>
          )}
          <div className="flex justify-between border-t pt-2 text-lg font-bold">
            <span>Grand total</span>
            <span>{formatCurrency(totals.grandTotal)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes for this bill"
          />
        </CardContent>
      </Card>

      <SaveButton onClick={handleSubmit} isChanged={isChanged} isSaving={isSaving}>
        Save bill
      </SaveButton>
    </div>
  )
}
