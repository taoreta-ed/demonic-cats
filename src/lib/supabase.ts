import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** false mientras no haya .env.local: la app funciona solo en modo invitado. */
export const isConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null

export function db(): SupabaseClient {
  if (!supabase) throw new Error('Supabase no está configurado')
  return supabase
}

export const PHOTO_BUCKET = 'cat-photos'
