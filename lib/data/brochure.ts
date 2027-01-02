import { cache } from "react"
import { createClient } from "@supabase/supabase-js"
import type { Brochure, Database } from "@/lib/types/database"

/**
 * What the public may see, or null while the brochure is off. Always read as a
 * signed-out visitor, so the page cannot show more to one person than another.
 */
export const getBrochure = cache(async (): Promise<Brochure | null> => {
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
  const { data, error } = await supabase.rpc("get_brochure")
  if (error) throw error
  return data
})
