// Acceso a los gatos con la misma interfaz para los dos modos:
// 'remote' (amigos aprobados, Supabase) y 'local' (invitados, IndexedDB).
import type { CoatType } from './coat'
import { extensionFor } from './image'
import { localDelete, localGet, localList, localPut } from './localCats'
import { db, PHOTO_BUCKET } from './supabase'
import type { BBox } from './types'

export type Mode = 'remote' | 'local'

export interface Cat {
  id: string
  source: Mode
  user_id: string | null
  name: string
  coat_type: CoatType
  coat_guess: CoatType | null
  confidence: number
  bbox: BBox | null
  created_at: string
  author: string | null
  photo_path?: string
  thumb_path?: string
}

export interface NewCat {
  name: string
  coat_type: CoatType
  coat_guess: CoatType | null
  confidence: number
  bbox: BBox | null
  photo: Blob
  thumb: Blob
}

type CatRow = Omit<Cat, 'source' | 'author'> & { author: { display_name: string | null } | null }

const SELECT = 'id, user_id, name, coat_type, coat_guess, confidence, bbox, created_at, photo_path, thumb_path, author:profiles(display_name)'

function fromRow(row: CatRow): Cat {
  return { ...row, source: 'remote', author: row.author?.display_name ?? null }
}

export async function saveCat(mode: Mode, input: NewCat, userId: string | null): Promise<void> {
  const id = crypto.randomUUID()
  const created_at = new Date().toISOString()
  const { photo, thumb, bbox, ...rest } = input
  // Copia plana: el bbox puede venir como proxy reactivo de Svelte, que IndexedDB no puede clonar.
  const fields = { ...rest, bbox: bbox ? { x: bbox.x, y: bbox.y, width: bbox.width, height: bbox.height } : null }

  if (mode === 'local') {
    await localPut({ id, created_at, photo, thumb, ...fields })
    return
  }

  if (!userId) throw new Error('Sin sesión')
  const photo_path = `${userId}/${id}.${extensionFor(photo)}`
  const thumb_path = `${userId}/${id}_thumb.${extensionFor(thumb)}`
  const bucket = db().storage.from(PHOTO_BUCKET)

  const uploads = await Promise.all([
    bucket.upload(photo_path, photo, { contentType: photo.type }),
    bucket.upload(thumb_path, thumb, { contentType: thumb.type }),
  ])
  const uploadError = uploads.find((u) => u.error)?.error
  if (uploadError) {
    await bucket.remove([photo_path, thumb_path])
    throw uploadError
  }

  const { error } = await db().from('cats').insert({ id, photo_path, thumb_path, ...fields })
  if (error) {
    await bucket.remove([photo_path, thumb_path])
    throw error
  }
}

export async function listMine(mode: Mode, userId: string | null): Promise<Cat[]> {
  if (mode === 'local') {
    const cats = await localList()
    return cats.map(({ photo: _p, thumb: _t, ...c }) => ({ ...c, source: 'local', user_id: null, author: null }))
  }
  const { data, error } = await db()
    .from('cats')
    .select(SELECT)
    .eq('user_id', userId!)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as unknown as CatRow[]).map(fromRow)
}

/** Gatos de todos los amigos aprobados (las políticas RLS impiden verlo a los invitados). */
export async function listFeed(limit = 60): Promise<Cat[]> {
  const { data, error } = await db()
    .from('cats')
    .select(SELECT)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return (data as unknown as CatRow[]).map(fromRow)
}

export async function updateCat(cat: Cat, patch: { name: string; coat_type: CoatType }) {
  if (cat.source === 'local') {
    const current = await localGet(cat.id)
    if (current) await localPut({ ...current, ...patch })
    return
  }
  const { error } = await db().from('cats').update(patch).eq('id', cat.id)
  if (error) throw error
}

export async function deleteCat(cat: Cat) {
  urlCache.delete(`${cat.id}:photo`)
  urlCache.delete(`${cat.id}:thumb`)
  if (cat.source === 'local') {
    await localDelete(cat.id)
    return
  }
  const { error } = await db().from('cats').delete().eq('id', cat.id)
  if (error) throw error
  await db().storage.from(PHOTO_BUCKET).remove([cat.photo_path!, cat.thumb_path!])
}

// --- URLs de imágenes -------------------------------------------------------

type Kind = 'photo' | 'thumb'
const urlCache = new Map<string, { url: string; expires: number }>()
const SIGNED_TTL = 60 * 60 // 1 h

/** URLs para mostrar las imágenes: object URLs (local) o URLs firmadas en lote (remoto). */
export async function imageUrls(cats: Cat[], kind: Kind): Promise<Map<string, string>> {
  const result = new Map<string, string>()
  const now = Date.now()
  const missing: Cat[] = []

  for (const cat of cats) {
    const hit = urlCache.get(`${cat.id}:${kind}`)
    if (hit && hit.expires > now) result.set(cat.id, hit.url)
    else missing.push(cat)
  }

  const local = missing.filter((c) => c.source === 'local')
  for (const cat of local) {
    const stored = await localGet(cat.id)
    if (!stored) continue
    const url = URL.createObjectURL(stored[kind])
    urlCache.set(`${cat.id}:${kind}`, { url, expires: Infinity })
    result.set(cat.id, url)
  }

  const remote = missing.filter((c) => c.source === 'remote')
  if (remote.length) {
    const paths = remote.map((c) => (kind === 'photo' ? c.photo_path! : c.thumb_path!))
    const { data, error } = await db().storage.from(PHOTO_BUCKET).createSignedUrls(paths, SIGNED_TTL)
    if (error) throw error
    data.forEach((entry, i) => {
      if (!entry.signedUrl) return
      const cat = remote[i]
      urlCache.set(`${cat.id}:${kind}`, { url: entry.signedUrl, expires: now + (SIGNED_TTL - 120) * 1000 })
      result.set(cat.id, entry.signedUrl)
    })
  }
  return result
}

const FUN_NAMES = [
  'Michi', 'Bigotes', 'Pelusa', 'Salem', 'Lucifer', 'Belcebú', 'Mefisto', 'Azufre',
  'Morgana', 'Nube', 'Tigre', 'Luna', 'Canela', 'Garfio', 'Diablillo', 'Sombra',
]

export function suggestName(): string {
  const name = FUN_NAMES[Math.floor(Math.random() * FUN_NAMES.length)]
  return `${name} #${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`
}
