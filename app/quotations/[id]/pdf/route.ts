import { getCompanyProfile } from "@/lib/data/company-profile"
import { getQuotationWithDetails } from "@/lib/data/quotations"
import { quotationPdfResponse } from "@/lib/pdf/render"

// Signed-out requests are redirected to /login by proxy.ts.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [quotation, profile] = await Promise.all([getQuotationWithDetails(id), getCompanyProfile()])
  if (!quotation) return new Response("Not found", { status: 404 })
  return quotationPdfResponse(quotation, profile)
}
