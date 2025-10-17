// DEPRECATED: Use @/lib/supabase-admin instead
// This file is kept for backwards compatibility with existing code

import { getSupabaseAnon, getSupabaseAdmin } from "./supabase-admin";

/**
 * @deprecated Use getSupabaseAnon() from @/lib/supabase-admin instead
 */
export const supabaseAnon = getSupabaseAnon();

/**
 * @deprecated Use getSupabaseAdmin() from @/lib/supabase-admin instead
 */
export function supabaseAdmin() {
  return getSupabaseAdmin();
}
