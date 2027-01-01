import { getCompanyProfile } from "@/lib/data/company-profile"
import { getInvoiceWithDetails } from "@/lib/data/invoices"
import { invoicePdfResponse } from "@/lib/pdf/render"
import { pdfLinkResponse } from "@/lib/pdf/share"

// Signed-out requests are redirected to /login by proxy.ts.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [invoice, profile] = await Promise.all([getInvoiceWithDetails(id), getCompanyProfile()])
  if (!invoice) return new Response("Not found", { status: 404 })
  return invoicePdfResponse(invoice, profile)
}

/** Stores the PDF and returns a link to it that can be sent to the customer. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [invoice, profile] = await Promise.all([getInvoiceWithDetails(id), getCompanyProfile()])
  if (!invoice) return Response.json({ error: "Not found" }, { status: 404 })
  return pdfLinkResponse("invoices", id, invoice.invoice_number, await invoicePdfResponse(invoice, profile))
}
