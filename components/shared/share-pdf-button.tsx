"use client"

import { useRef, useState, useSyncExternalStore } from "react"
import { Download, Share } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

const noSubscription = () => () => {}

/** Touch devices get the system share sheet; computers get a normal download. */
function canShareFiles() {
  if (!window.matchMedia("(pointer: coarse)").matches || !navigator.canShare) return false
  return navigator.canShare({ files: [new File([""], "a.pdf", { type: "application/pdf" })] })
}

async function fetchPdf(url: string, fileName: string) {
  const response = await fetch(url, { cache: "no-store" })
  if (response.redirected) throw new Error("Please sign in again, then retry")
  if (!response.ok || !response.headers.get("content-type")?.includes("application/pdf")) {
    throw new Error("Could not create the PDF. Please try again.")
  }
  const missing = response.headers.get("x-missing-images")
  if (missing) {
    toast.warning(
      `The ${missing.replace(",", " and ")} could not be added to the PDF. Upload it again in Settings as a PNG or JPG image.`
    )
  }
  return new File([await response.blob()], fileName, { type: "application/pdf" })
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement("a")
  link.href = url
  link.download = file.name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function SharePdfButton({ url, documentNumber }: { url: string; documentNumber: string }) {
  const [isPreparing, setIsPreparing] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const fileRef = useRef<File | null>(null)
  const shares = useSyncExternalStore(noSubscription, canShareFiles, () => false)

  async function handleClick() {
    setIsPreparing(true)
    try {
      const fileName = `${documentNumber.replace(/[^A-Za-z0-9_-]+/g, "-")}.pdf`
      const file = fileRef.current ?? (await fetchPdf(url, fileName))
      if (!shares) {
        download(file)
        return
      }
      fileRef.current = file
      await navigator.share({ files: [file] })
      fileRef.current = null
      setIsReady(false)
    } catch (error) {
      const name = error instanceof Error ? error.name : ""
      if (name === "AbortError") return // closed the share sheet
      if (name === "NotAllowedError" && fileRef.current) {
        // Safari only opens the share sheet shortly after a tap. If the PDF took
        // too long, keep it and let the next tap share it immediately.
        setIsReady(true)
        toast.info("PDF is ready. Tap the button again to share it.")
        return
      }
      toast.error(name === "Error" ? (error as Error).message : "Could not create the PDF. Check your connection and try again.")
    } finally {
      setIsPreparing(false)
    }
  }

  const Icon = shares ? Share : Download
  return (
    <Button type="button" variant="outline" onClick={handleClick} disabled={isPreparing}>
      {isPreparing ? <Spinner /> : <Icon className="size-4" />}
      {isPreparing ? "Preparing..." : isReady ? "Tap to share" : shares ? "Share PDF" : "Download PDF"}
    </Button>
  )
}
