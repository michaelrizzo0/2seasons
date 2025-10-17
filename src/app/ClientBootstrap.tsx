'use client'
import { useEffect } from 'react'
import { initSupabaseAuthSync } from '@/lib/supabase-browser'

export default function ClientBootstrap() {
  useEffect(() => {
    initSupabaseAuthSync()
  }, [])
  return null
}

