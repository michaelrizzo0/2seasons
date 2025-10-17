// src/lib/supabase-browser.ts
'use client'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

let _client: SupabaseClient<Database> | undefined
let _authSyncInitialized = false

export function getSupabaseClient(): SupabaseClient<Database> {
  if (_client) return _client

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon) {
    throw new Error('Missing Supabase envs (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)')
  }

  _client = createClient<Database>(url, anon, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: { eventsPerSecond: 10 },
    },
  })

  return _client
}

/**
 * Keep Realtime token in sync with auth state.
 * Call once on app startup (client-side).
 */
export function initSupabaseAuthSync(): void {
  if (_authSyncInitialized) return
  _authSyncInitialized = true

  const sb = getSupabaseClient()
  sb.auth.onAuthStateChange((_event, session) => {
    sb.realtime.setAuth(session?.access_token ?? '')
  })
}
