import { pdfFileName } from "@/lib/format"
import { createClient } from "@/lib/supabase/server"

const LINK_LIFETIME_SECONDS = 30 * 24 * 60 * 60

/** Stores the PDF privately and returns a link to it that expires. */
export async function pdfLinkResponse(
  folder: "invoices" | "quotations",
  id: string,
  documentNumber: string,
  pdf: Response
) {
  if (!pdf.ok) return Response.json({ error: "Could not create the PDF." }, { status: 500 })

  const supabase = await createClient()
  const documents = supabase.storage.from("documents")
  const path = `${folder}/${id}/${pdfFileName(documentNumber)}`

  const { error: uploadError } = await documents.upload(path, await pdf.arrayBuffer(), {
    upsert: true,
    contentType: "application/pdf",
  })
  if (uploadError) return Response.json({ error: uploadError.message }, { status: 500 })

  const { data, error } = await documents.createSignedUrl(path, LINK_LIFETIME_SECONDS)
  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ url: data.signedUrl })
}

/** Stops links to a deleted bill or quotation from working. */
export async function removeSharedPdf(folder: "invoices" | "quotations", id: string) {
  const supabase = await createClient()
  const documents = supabase.storage.from("documents")
  const { data: files } = await documents.list(`${folder}/${id}`)
  if (files?.length) await documents.remove(files.map((f) => `${folder}/${id}/${f.name}`))
}
