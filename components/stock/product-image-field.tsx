"use client"

import { useEffect, useRef, useState, type ChangeEvent } from "react"
import { Camera, ImagePlus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { ProductImage } from "@/components/stock/product-image"
import { resizeImage } from "@/lib/resize-image"

/** `undefined` = keep the saved photo, `null` = remove it, File = new photo. */
export type ImageChange = File | null | undefined

export function ProductImageField({
  savedUrl,
  change,
  onChange,
}: {
  savedUrl: string | null
  change: ImageChange
  onChange: (change: ImageChange) => void
}) {
  const cameraRef = useRef<HTMLInputElement>(null)
  const libraryRef = useRef<HTMLInputElement>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isReading, setIsReading] = useState(false)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const url = change === undefined ? savedUrl : change && previewUrl

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    setIsReading(true)
    try {
      const resized = await resizeImage(file)
      setPreviewUrl(URL.createObjectURL(resized))
      onChange(resized)
    } catch {
      toast.error("Could not read that image. Try a JPG or PNG photo.")
    } finally {
      setIsReading(false)
      input.value = "" // lets the same file be picked again
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <ProductImage url={url} name="Product photo" className="size-24" />
      <div className="space-y-2">
        <p className="text-sm font-medium">Photo (optional)</p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="hidden pointer-coarse:inline-flex"
            disabled={isReading}
            onClick={() => cameraRef.current?.click()}
          >
            <Camera className="size-4" />
            Take photo
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isReading}
            onClick={() => libraryRef.current?.click()}
          >
            {isReading ? <Spinner /> : <ImagePlus className="size-4" />}
            {url ? "Replace photo" : "Choose photo"}
          </Button>
          {url && (
            <Button
              type="button"
              variant="ghost"
              disabled={isReading}
              onClick={() => onChange(savedUrl ? null : undefined)}
            >
              <Trash2 className="size-4" />
              Remove
            </Button>
          )}
        </div>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="hidden"
        aria-label="Take product photo"
      />
      <input
        ref={libraryRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
        aria-label="Choose product photo"
      />
    </div>
  )
}
