"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { productSchema, type ProductValues } from "@/lib/validation/product"

type Supabase = Awaited<ReturnType<typeof createClient>>

const MAX_IMAGE_BYTES = 900_000

async function uploadImage(supabase: Supabase, image: File) {
  if (image.type !== "image/jpeg" || image.size > MAX_IMAGE_BYTES) {
    return { url: null, error: "That photo could not be used. Try another one." }
  }
  const path = `${crypto.randomUUID()}.jpg`
  const bucket = supabase.storage.from("products")
  const { error } = await bucket.upload(path, image, { contentType: "image/jpeg" })
  if (error) return { url: null, error: `Photo not saved: ${error.message}` }
  return { url: bucket.getPublicUrl(path).data.publicUrl, error: null }
}

async function removeImage(supabase: Supabase, url: string | null | undefined) {
  const path = url?.split("/products/").pop()
  if (path) await supabase.storage.from("products").remove([path])
}

async function savedImageUrl(supabase: Supabase, id: string) {
  const { data } = await supabase.from("products").select("image_url").eq("id", id).maybeSingle()
  return data?.image_url
}

export async function createProduct(values: ProductValues, image?: File | null) {
  const parsed = productSchema.safeParse(values)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid data" }

  const supabase = await createClient()
  const uploaded = image ? await uploadImage(supabase, image) : null
  if (uploaded?.error) return { error: uploaded.error }

  const { error } = await supabase
    .from("products")
    .insert({ ...parsed.data, ...(uploaded && { image_url: uploaded.url }) })
  if (error) {
    await removeImage(supabase, uploaded?.url)
    return { error: error.message }
  }

  revalidatePath("/stock")
  return { error: null }
}

/**
 * `stockEdited` is false when the user left the quantity alone. It is then not
 * saved, so bills made while the form was open are not undone.
 * `image`: undefined keeps the saved photo, null removes it, a File replaces it.
 */
export async function updateProduct(
  id: string,
  values: ProductValues,
  stockEdited: boolean,
  image?: File | null
) {
  const parsed = productSchema.safeParse(values)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid data" }

  const { stock_qty, ...details } = parsed.data
  const changes = stockEdited ? { ...details, stock_qty } : details

  const supabase = await createClient()
  const imageChanged = image !== undefined
  const previousUrl = imageChanged ? await savedImageUrl(supabase, id) : null
  const uploaded = image ? await uploadImage(supabase, image) : null
  if (uploaded?.error) return { error: uploaded.error }

  const { error } = await supabase
    .from("products")
    .update({ ...changes, ...(imageChanged && { image_url: uploaded?.url ?? null }) })
    .eq("id", id)
  if (error) {
    await removeImage(supabase, uploaded?.url)
    return { error: error.message }
  }
  await removeImage(supabase, previousUrl)

  revalidatePath("/stock")
  return { error: null }
}

export async function deleteProduct(id: string) {
  const supabase = await createClient()
  const imageUrl = await savedImageUrl(supabase, id)
  const { error } = await supabase.from("products").delete().eq("id", id)
  if (error) return { error: error.message }
  await removeImage(supabase, imageUrl)

  revalidatePath("/stock")
  return { error: null }
}
