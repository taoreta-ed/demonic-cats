import type { Session } from '@supabase/supabase-js'
import { db, isConfigured, supabase } from './supabase'

export interface Profile {
  id: string
  display_name: string | null
  training_consent: boolean
  /** Solo el administrador lo activa (panel de Supabase). Sin él, la cuenta usa el modo invitado. */
  approved: boolean
}

const GUEST_KEY = 'dc.guest'

export const auth = $state({
  ready: false,
  session: null as Session | null,
  profile: null as Profile | null,
  /** Entró con "Probar sin cuenta" (o no hay Supabase configurado). */
  guest: false,
})

/**
 * 'remote': amigo aprobado; sus gatos van a Supabase y ve el feed.
 * 'local': invitado o cuenta pendiente; sus gatos se quedan en este navegador.
 */
export function dataMode(): 'remote' | 'local' {
  return auth.profile?.approved ? 'remote' : 'local'
}

async function loadProfile() {
  const userId = auth.session?.user.id
  if (!userId) {
    auth.profile = null
    return
  }
  const { data, error } = await db()
    .from('profiles')
    .select('id, display_name, training_consent, approved')
    .eq('id', userId)
    .single()
  if (error) console.error('No se pudo cargar el perfil', error)
  auth.profile = data
}

export async function initAuth() {
  auth.guest = !isConfigured || localStorage.getItem(GUEST_KEY) === '1'
  if (supabase) {
    const { data } = await supabase.auth.getSession()
    auth.session = data.session
    await loadProfile()
    supabase.auth.onAuthStateChange((_event, session) => {
      const changedUser = session?.user.id !== auth.session?.user.id
      auth.session = session
      if (changedUser) void loadProfile()
    })
  }
  auth.ready = true
}

export async function sendCode(email: string) {
  const { error } = await db().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: window.location.origin },
  })
  if (error) throw error
}

export async function verifyCode(email: string, token: string) {
  const { data, error } = await db().auth.verifyOtp({ email, token, type: 'email' })
  if (error) throw error
  auth.session = data.session
  setGuest(false)
  await loadProfile()
}

export async function saveProfile(display_name: string, training_consent: boolean) {
  const id = auth.session?.user.id
  if (!id) throw new Error('Sin sesión')
  const { error } = await db().from('profiles').update({ display_name, training_consent }).eq('id', id)
  if (error) throw error
  await loadProfile()
}

/** Vuelve a leer el perfil (por ejemplo, para ver si ya te aprobaron). */
export const refreshProfile = loadProfile

export function setGuest(on: boolean) {
  auth.guest = on || !isConfigured
  if (on) localStorage.setItem(GUEST_KEY, '1')
  else localStorage.removeItem(GUEST_KEY)
}

export async function signOut() {
  setGuest(false)
  if (supabase) await supabase.auth.signOut()
  auth.session = null
  auth.profile = null
}
