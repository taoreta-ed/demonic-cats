// Almacén del modo invitado: los gatos (con sus fotos) se guardan en IndexedDB,
// solo en este navegador. Nunca se suben al servidor.
import type { CoatType } from './coat'
import type { BBox } from './types'

export interface LocalCat {
  id: string
  name: string
  coat_type: CoatType
  coat_guess: CoatType | null
  confidence: number
  bbox: BBox | null
  created_at: string
  photo: Blob
  thumb: Blob
}

const DB_NAME = 'demonic-cats'
const STORE = 'cats'

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function localList(): Promise<LocalCat[]> {
  const all = await run<LocalCat[]>('readonly', (s) => s.getAll())
  return all.sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function localPut(cat: LocalCat) {
  return run('readwrite', (s) => s.put(cat))
}

export function localDelete(id: string) {
  return run('readwrite', (s) => s.delete(id))
}

export function localGet(id: string) {
  return run<LocalCat | undefined>('readonly', (s) => s.get(id))
}
