"use client"

import { useState } from "react"
import Image from "next/image"
import { toast } from "sonner"

import { FilePickerButton } from "@/components/shared/file-picker-button"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { SignaturePad } from "@/components/signature/signature-pad"
import { uploadSeal } from "@/lib/actions/settings"
import type { CompanyProfile } from "@/lib/types/database"

export function SealSignatureForm({ profile }: { profile: CompanyProfile }) {
  const [sealUrl, setSealUrl] = useState(profile.seal_url)
  const [signatureUrl, setSignatureUrl] = useState(profile.signature_url)
  const [isUploading, setIsUploading] = useState(false)
  const [signatureOpen, setSignatureOpen] = useState(false)

  async function handleSealChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.set("file", file)

    setIsUploading(true)
    const result = await uploadSeal(formData)
    setIsUploading(false)
    input.value = "" // lets the same file be picked again

    if (result.error) {
      toast.error(result.error)
      return
    }
    toast.success("Seal image saved")
    if (result.url) setSealUrl(result.url)
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
        <Label>Company seal</Label>
        <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-md border border-dashed bg-white">
          {sealUrl ? (
            <Image
              src={sealUrl}
              alt="Company seal"
              width={128}
              height={128}
              className="h-full w-full object-contain"
              unoptimized
            />
          ) : (
            <span className="px-2 text-center text-xs text-muted-foreground">
              No seal uploaded
            </span>
          )}
        </div>
        <FilePickerButton
          aria-label="Upload company seal"
          accept="image/*"
          disabled={isUploading}
          onChange={handleSealChange}
        >
          {isUploading && <Spinner />}
          {isUploading ? "Uploading..." : sealUrl ? "Replace seal image" : "Upload seal image"}
        </FilePickerButton>
      </div>

      <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
        <Label>Authorized signature</Label>
        <div className="flex h-32 w-full max-w-xs items-center justify-center overflow-hidden rounded-md border border-dashed bg-white">
          {signatureUrl ? (
            <Image
              src={signatureUrl}
              alt="Signature"
              width={256}
              height={128}
              className="h-full w-full object-contain"
              unoptimized
            />
          ) : (
            <span className="px-2 text-center text-xs text-muted-foreground">
              No signature saved
            </span>
          )}
        </div>
        <Dialog open={signatureOpen} onOpenChange={setSignatureOpen}>
          <DialogTrigger render={<Button type="button" variant="outline" />}>
            {signatureUrl ? "Redraw signature" : "Draw signature"}
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Draw your signature</DialogTitle>
            </DialogHeader>
            <SignaturePad
              onSaved={(url) => {
                setSignatureUrl(url)
                setSignatureOpen(false)
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
