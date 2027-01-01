import { getCompanyProfile } from "@/lib/data/company-profile"
import { getInvoiceWithDetails } from "@/lib/data/invoices"
import { invoicePdfResponse } from "@/lib/pdf/render"

// Signed-out requests are redirected to /login by proxy.ts.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [invoice, profile] = await Promise.all([getInvoiceWithDetails(id), getCompanyProfile()])
  if (!invoice) return new Response("Not found", { status: 404 })
  return invoicePdfResponse(invoice, profile)
}
