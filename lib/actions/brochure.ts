"use server"

import { revalidatePath } from "next/cache"
import { updateCompanyProfile } from "@/lib/actions/settings"
import { createClient } from "@/lib/supabase/server"

export async function setBrochureEnabled(enabled: boolean) {
  return updateCompanyProfile({ brochure_enabled: enabled })
}

export async function setProductInBrochure(id: string, visible: boolean) {
  const supabase = await createClient()
  const { error } = await supabase.from("products").update({ in_brochure: visible }).eq("id", id)
  if (error) return { error: error.message }

  revalidatePath("/settings")
  return { error: null }
}

export async function setAllProductsInBrochure(visible: boolean) {
  const supabase = await createClient()
  const { error } = await supabase
    .from("products")
    .update({ in_brochure: visible })
    .eq("in_brochure", !visible)
  if (error) return { error: error.message }

  revalidatePath("/settings")
  return { error: null }
}
