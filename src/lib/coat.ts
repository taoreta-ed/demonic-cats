// Tipos de pelaje y heurística de color para sugerir uno a partir de los píxeles del gato.
// Es una versión inicial: el usuario puede corregir la sugerencia, y esas correcciones
// (coat_guess → coat_type) servirán para entrenar un modelo propio en la v2.

export const COAT_TYPES = [
  'gris',
  'naranja',
  'blanco',
  'negro',
  'atigrado',
  'tricolor',
  'carey',
  'esmoquin',
  'siames',
] as const

export type CoatType = (typeof COAT_TYPES)[number]

export const COAT_INFO: Record<CoatType, { label: string; color: string }> = {
  gris: { label: 'Gris', color: '#9ca3af' },
  naranja: { label: 'Naranja', color: '#fb923c' },
  blanco: { label: 'Blanco', color: '#f5f5f4' },
  negro: { label: 'Negro', color: '#27272a' },
  atigrado: { label: 'Atigrado', color: '#a16207' },
  tricolor: { label: 'Tricolor', color: 'conic-gradient(#f5f5f4 0 33%, #fb923c 0 66%, #27272a 0)' },
  carey: { label: 'Carey', color: 'linear-gradient(135deg, #27272a 50%, #c2410c 50%)' },
  esmoquin: { label: 'Esmoquin', color: 'linear-gradient(90deg, #27272a 50%, #f5f5f4 50%)' },
  siames: { label: 'Siamés', color: 'radial-gradient(#f5e6d3 45%, #57402c 75%)' },
}

export type PixelClass = 'blanco' | 'negro' | 'gris' | 'naranja' | 'otro'
export type ColorFractions = Record<PixelClass, number>

/** RGB (0–255) → HSV con h en grados (0–360) y s, v en 0–1. */
export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, max === 0 ? 0 : d / max, max]
}

export function classifyPixel(r: number, g: number, b: number): PixelClass {
  const [h, s, v] = rgbToHsv(r, g, b)
  if (v < 0.22) return 'negro'
  if (s < 0.2 && v > 0.75) return 'blanco'
  if (s < 0.2) return 'gris'
  // Incluye el naranja en sombra; por debajo de v 0.45 ya es marrón (atigrado).
  if (h >= 5 && h <= 45 && s >= 0.3 && v >= 0.45) return 'naranja'
  return 'otro'
}

/** Proporción de cada clase de color en un buffer RGBA. */
export function colorFractions(rgba: ArrayLike<number>): ColorFractions {
  const counts: ColorFractions = { blanco: 0, negro: 0, gris: 0, naranja: 0, otro: 0 }
  const total = Math.floor(rgba.length / 4)
  if (total === 0) return counts
  for (let i = 0; i < total * 4; i += 4) {
    counts[classifyPixel(rgba[i], rgba[i + 1], rgba[i + 2])]++
  }
  for (const k of Object.keys(counts) as PixelClass[]) counts[k] /= total
  return counts
}

/** Sugiere un tipo de pelaje a partir de las proporciones de color. */
export function coatFromFractions(f: ColorFractions): CoatType {
  if (f.blanco >= 0.12 && f.naranja >= 0.12 && f.negro >= 0.08) return 'tricolor'
  if (f.negro >= 0.2 && f.blanco >= 0.2 && f.negro + f.blanco >= 0.7) return 'esmoquin'
  if (f.negro >= 0.2 && f.naranja >= 0.2 && f.blanco < 0.12) return 'carey'

  const solids: [CoatType, number][] = [
    ['negro', f.negro],
    ['blanco', f.blanco],
    ['gris', f.gris],
    ['naranja', f.naranja],
  ]
  const [best, share] = solids.reduce((a, b) => (b[1] > a[1] ? b : a))
  if (share >= 0.55) return best

  // Mezcla sin un color claro: lo más común es un atigrado.
  return 'atigrado'
}

/** Atajo: píxeles RGBA del gato → tipo sugerido. */
export function guessCoat(rgba: ArrayLike<number>): CoatType {
  return coatFromFractions(colorFractions(rgba))
}
