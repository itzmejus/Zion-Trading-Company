import { getCompanyProfile } from "@/lib/data/company-profile"
import { getQuotationWithDetails } from "@/lib/data/quotations"
import { quotationPdfResponse } from "@/lib/pdf/render"
import { pdfLinkResponse } from "@/lib/pdf/share"

// Signed-out requests are redirected to /login by proxy.ts.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [quotation, profile] = await Promise.all([getQuotationWithDetails(id), getCompanyProfile()])
  if (!quotation) return new Response("Not found", { status: 404 })
  return quotationPdfResponse(quotation, profile)
}

/** Stores the PDF and returns a link to it that can be sent to the customer. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [quotation, profile] = await Promise.all([getQuotationWithDetails(id), getCompanyProfile()])
  if (!quotation) return Response.json({ error: "Not found" }, { status: 404 })
  return pdfLinkResponse("quotations", id, quotation.quote_number, await quotationPdfResponse(quotation, profile))
}
