import type { Metadata } from "next"
import { connection } from "next/server"

import { BrochureProducts } from "@/components/brochure/brochure-products"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { getBrochure } from "@/lib/data/brochure"
import { whatsappDigits, whatsappUrl } from "@/lib/whatsapp"

export async function generateMetadata(): Promise<Metadata> {
  await connection()
  const brochure = await getBrochure()
  const title = brochure ? `${brochure.company_name} - Products` : "Brochure not available"
  const description = brochure ? "Our products and prices." : undefined
  return {
    title,
    description,
    openGraph: { title, description },
    robots: { index: false }, // for people who were sent the link, not search engines
  }
}

/** Public: proxy.ts lets signed-out visitors open this page. */
export default async function BrochurePage() {
  await connection()
  const brochure = await getBrochure()

  if (!brochure) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-2 p-6 text-center">
        <h1 className="text-xl font-semibold">This brochure is not available</h1>
        <p className="text-muted-foreground">Please contact the company that sent you the link.</p>
      </main>
    )
  }

  const digits = whatsappDigits(brochure.phone)
  return (
    <div className="min-h-dvh bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 p-4 md:p-6">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight break-words">
              {brochure.company_name}
            </h1>
            <p className="text-base text-muted-foreground">Products and prices</p>
          </div>
          {brochure.phone && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <a
                href={`tel:${brochure.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
              >
                {brochure.phone}
              </a>
              {digits && (
                <a
                  href={whatsappUrl(digits, "Hello, I saw your product brochure and have an enquiry.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#128c4a] px-4 font-medium text-white hover:bg-[#0f7a40]"
                >
                  <WhatsAppIcon className="size-5" />
                  Enquire
                </a>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 md:p-6">
        <BrochureProducts products={brochure.products} />
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-sm text-muted-foreground md:px-6">
        GST is extra. Prices may change without notice.
      </footer>
    </div>
  )
}
