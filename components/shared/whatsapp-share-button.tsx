"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { formatCurrency } from "@/lib/format"
import { whatsappDigits, whatsappUrl } from "@/lib/whatsapp"
import type { Customer } from "@/lib/types/database"

const NO_LINK = "Could not prepare the PDF link. Check your connection and try again."

async function createPdfLink(pdfUrl: string): Promise<string> {
  const response = await fetch(pdfUrl, { method: "POST" })
  if (response.redirected) throw new Error("Please sign in again, then retry.")
  const body = await response.json().catch(() => null)
  if (!body?.url) throw new Error(body?.error ?? NO_LINK)
  return body.url
}

export function WhatsAppShareButton({
  pdfUrl,
  documentLabel,
  documentNumber,
  total,
  customer,
  senderName,
}: {
  pdfUrl: string
  documentLabel: "bill" | "quotation"
  documentNumber: string
  total: number
  customer: Pick<Customer, "name" | "contact_person" | "whatsapp" | "phone">
  senderName: string
}) {
  const [open, setOpen] = useState(false)
  const [number, setNumber] = useState(customer.whatsapp || customer.phone)
  const [link, setLink] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const digits = whatsappDigits(number)

  async function prepareLink() {
    setError(null)
    try {
      setLink(await createPdfLink(pdfUrl))
    } catch (e) {
      setError(e instanceof Error && e.name === "Error" ? e.message : NO_LINK)
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen && !link) prepareLink()
  }

  const message = [
    `Hello ${customer.contact_person || customer.name},`,
    `Here is your ${documentLabel} ${documentNumber} for ${formatCurrency(total)}:`,
    link,
    `Thank you,\n${senderName}`,
  ].join("\n\n")

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button type="button" variant="outline" />}>
        <WhatsAppIcon className="size-5 text-[#128c4a]" />
        WhatsApp
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share in WhatsApp</DialogTitle>
          <DialogDescription>
            Opens a chat with {customer.name}, with a link to the {documentLabel} PDF ready to
            send. The link works for 30 days.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="whatsapp-number">WhatsApp number</Label>
          <Input
            id="whatsapp-number"
            type="tel"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="98765 43210"
            aria-invalid={!digits}
          />
          {!digits ? (
            <p className="text-sm text-destructive">
              Enter a 10-digit mobile number, or the full number with country code.
            </p>
          ) : (
            !customer.whatsapp && (
              <p className="text-sm text-muted-foreground">
                No WhatsApp number is saved for this company. Add it in Companies to use it every
                time.
              </p>
            )
          )}
        </div>

        {error ? (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
            <Button type="button" variant="outline" className="w-full" onClick={prepareLink}>
              Try again
            </Button>
          </div>
        ) : link && digits ? (
          // A real link: iPad only opens the WhatsApp app from a direct tap on one.
          <Button
            nativeButton={false}
            className="w-full bg-[#128c4a] text-white hover:bg-[#0f7a40]"
            onClick={() => setOpen(false)}
            render={
              <a href={whatsappUrl(digits, message)} target="_blank" rel="noopener noreferrer" />
            }
          >
            <WhatsAppIcon className="size-5" />
            Open WhatsApp
          </Button>
        ) : (
          <Button type="button" className="w-full" disabled>
            {!link && <Spinner />}
            {link ? "Open WhatsApp" : "Preparing link..."}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
