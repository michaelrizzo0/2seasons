// src/lib/supabase-admin.ts
// Secure server-side Supabase clients (admin + anon)
// ⚠️ Admin bypasses RLS. NEVER use in client bundles.

import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

// Cache to avoid multiple instances in dev/hot reload / serverless
const g = globalThis as unknown as {
  __sb_admin?: SupabaseClient<Database>
  __sb_anon?: SupabaseClient<Database>
}

/** Private envs for server-side use only */
function requireEnv(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`Missing env: ${name}`)
  return v
}

/**
 * Service role client — bypasses RLS
 * Use ONLY in API routes / server-only code (never send to the browser!)
 */
export function getSupabaseAdmin(): SupabaseClient<Database> {
  if (!g.__sb_admin) {
    const supabaseUrl =
      process.env.SUPABASE_URL || // prefer private var
      process.env.NEXT_PUBLIC_SUPABASE_URL // fallback if your setup only has this
    const supabaseServiceKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl) {
      throw new Error('Missing env: SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL as fallback)')
    }

    g.__sb_admin = createClient<Database>(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    })
  }
  return g.__sb_admin
}

/**
 * Anon client — respects RLS
 * Safe for server-side public reads; still do NOT ship the key to the browser unless intended.
 */
export function getSupabaseAnon(): SupabaseClient<Database> {
  if (!g.__sb_anon) {
    const supabaseUrl =
      process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey =
      process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl) throw new Error('Missing env: SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)')
    if (!supabaseAnonKey) throw new Error('Missing env: SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY)')

    g.__sb_anon = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    })
  }
  return g.__sb_anon
}

// Back-compat (so old imports keep working)
export const supabaseAdmin = getSupabaseAdmin
