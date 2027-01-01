"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { removeSharedPdf } from "@/lib/pdf/share"
import { financialYearLabel } from "@/lib/numbering"
import { computeLineItem, computeDocumentTotals } from "@/lib/gst"
import { invoiceInputSchema, type InvoiceInput } from "@/lib/validation/invoice"

export async function createInvoice(input: InvoiceInput) {
  const parsed = invoiceInputSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid data" }
  const { customer_id, invoice_date, bill_type, notes, items } = parsed.data

  const supabase = await createClient()

  const [{ data: profile, error: profileErr }, { data: customer, error: customerErr }] =
    await Promise.all([
      supabase.from("company_profile").select("state, invoice_prefix").limit(1).single(),
      supabase.from("customers").select("state").eq("id", customer_id).single(),
    ])

  if (profileErr) return { error: profileErr.message }
  if (customerErr) return { error: customerErr.message }

  const sameState = !!profile.state && profile.state === customer.state

  const computed = items.map((item) => ({
    item,
    calc: computeLineItem(
      {
        qty: item.qty,
        rate: item.rate,
        discountPercent: item.discount_percent,
        sgstPercent: item.sgst_percent,
        cgstPercent: item.cgst_percent,
      },
      sameState
    ),
  }))

  const totals = computeDocumentTotals(
    computed.map(({ item, calc }) => ({
      qty: item.qty,
      rate: item.rate,
      discountPercent: item.discount_percent,
      sgstPercent: item.sgst_percent,
      cgstPercent: item.cgst_percent,
      ...calc,
    }))
  )

  // One database transaction: checks stock, numbers the bill, saves it and
  // reduces stock. If anything fails, nothing is saved.
  const { data: invoiceId, error } = await supabase.rpc("create_invoice", {
    p_invoice: {
      invoice_date,
      bill_type,
      customer_id,
      notes: notes ?? "",
      subtotal: totals.subtotal,
      discount_total: totals.discountTotal,
      cgst_total: totals.cgstTotal,
      sgst_total: totals.sgstTotal,
      igst_total: totals.igstTotal,
      grand_total: totals.grandTotal,
    },
    p_items: computed.map(({ item, calc }, index) => ({
      product_id: item.product_id ?? null,
      item_name: item.item_name,
      hsn_code: item.hsn_code ?? "",
      qty: item.qty,
      rate: item.rate,
      discount_percent: item.discount_percent,
      sgst_percent: item.sgst_percent,
      cgst_percent: item.cgst_percent,
      cgst_amount: calc.cgstAmount,
      sgst_amount: calc.sgstAmount,
      igst_amount: calc.igstAmount,
      gross_amount: calc.gross,
      total_amount: calc.total,
      sort_order: index,
    })),
    p_prefix: profile.invoice_prefix,
    p_financial_year: financialYearLabel(),
  })

  if (error) return { error: error.message }

  revalidatePath("/invoices")
  revalidatePath("/stock")
  redirect(`/invoices/${invoiceId}`)
}

export async function deleteInvoice(id: string) {
  const supabase = await createClient()

  const { error } = await supabase.rpc("delete_invoice", { p_invoice_id: id })
  if (error) return { error: error.message }
  await removeSharedPdf("invoices", id)

  revalidatePath("/invoices")
  revalidatePath("/stock")
  return { error: null }
}
