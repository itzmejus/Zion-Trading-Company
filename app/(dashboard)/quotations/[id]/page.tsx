import { notFound } from "next/navigation"
import { ArrowLeft, Printer } from "lucide-react"

import { QuotationPrintTemplate } from "@/components/print/quotation-print-template"
import { DeleteConfirmButton } from "@/components/shared/delete-confirm-button"
import { SharePdfButton } from "@/components/shared/share-pdf-button"
import { WhatsAppShareButton } from "@/components/shared/whatsapp-share-button"
import { LinkButton } from "@/components/shared/link-button"
import { getQuotationWithDetails } from "@/lib/data/quotations"
import { getCompanyProfile } from "@/lib/data/company-profile"
import { deleteQuotation } from "@/lib/actions/quotations"

export default async function QuotationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [quotation, companyProfile] = await Promise.all([
    getQuotationWithDetails(id),
    getCompanyProfile(),
  ])

  if (!quotation) notFound()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <LinkButton variant="ghost" href="/quotations">
          <ArrowLeft className="size-4" />
          Back to Quotations
        </LinkButton>
        <div className="flex flex-wrap gap-2">
          <SharePdfButton url={`/quotations/${id}/pdf`} documentNumber={quotation.quote_number} />
          <WhatsAppShareButton
            pdfUrl={`/quotations/${id}/pdf`}
            documentLabel="quotation"
            documentNumber={quotation.quote_number}
            total={quotation.grand_total}
            customer={quotation.customer}
            senderName={companyProfile.company_name}
          />
          <LinkButton variant="outline" href={`/quotations/${id}/print`} target="_blank">
            <Printer className="size-4" />
            Print
          </LinkButton>
          <DeleteConfirmButton
            itemLabel="Quotation"
            onConfirm={deleteQuotation.bind(null, id)}
            redirectTo="/quotations"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-muted/30 p-2 xl:p-4">
        <QuotationPrintTemplate quotation={quotation} companyProfile={companyProfile} />
      </div>
    </div>
  )
}
