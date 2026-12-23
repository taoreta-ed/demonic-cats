// Fondo de la app: tejados con gatos en píxeles, de noche y de día, con la misma composición.
// La técnica (bloques de 4px, tramado Bayer y semilla fija) viene de la escena `pixel` de Misty,
// cuyo <misty-backdrop> no admite escenas propias.
//
// Es estático a propósito: animar algo detrás del cristal recalcularía cada desenfoque.

export type Theme = 'light' | 'dark'

const PIXEL = 4 // px de CSS por «píxel»

interface Palette {
  sky: string[]
  roofs: [back: string, front: string]
  window: string
  eyes: string
  horns: string
  orb: string
  orbShade: string
}

// Los gatos llevan el color de sus tejados, y todo salvo ojos y cuernos (bloques sueltos de 4px) deja el texto
// en 4.5:1 o más, también el atenuado. Al cambiar un color, compruébalo con contrastRatio() de Misty.
const PALETTES: Record<Theme, Palette> = {
  dark: {
    sky: ['#0f0a1e', '#170f2e', '#21153e', '#2d1b4e', '#3b225c', '#4a2965', '#552a64'],
    roofs: ['#2a1a48', '#130c26'],
    window: '#463350',
    eyes: '#d9b24a',
    horns: '#b4113c',
    orb: '#44376a',
    orbShade: '#3d325f',
  },
  light: {
    sky: ['#a9c4f5', '#bdcbf7', '#cfd3f8', '#e0daf7', '#efe0f3', '#fae3ea', '#ffe3d8'],
    roofs: ['#d0c1ec', '#b9b5e8'],
    window: '#e0d6f5',
    eyes: '#fff3c4',
    horns: '#e76879',
    orb: '#fff3c4',
    orbShade: '#ffe39a',
  },
}

const STARS = ['#372d5c', '#40356a', '#44376a']
const CLOUD = { light: '#ffffff', shade: '#e4e6fb' }

/** Color de los bordes de la escena, para <html> y las barras del navegador. */
export const edges = (theme: Theme) => ({ top: PALETTES[theme].sky[0], bottom: PALETTES[theme].roofs[1] })

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

// `#` cuerpo, `o` ojo, `h` cuerno. La última fila se apoya en el tejado.
const SITTING = [
  '..h.h......',
  '#.h.h.#....',
  '##...##....',
  '#######....',
  '#o###o#....',
  '#######....',
  '.#####...#.',
  '.#####....#',
  '#######...#',
  '#######..##',
  '##########.',
]
const WALKING = [
  '#..#..........#.',
  '####...........#',
  '#o##...........#',
  '###############.',
  '.#############..',
  '..############..',
  '..##.......##...',
  '..#.#.....#.#...',
]
const SLEEPING = [
  '.........#..#',
  '..######.####',
  '.############',
  '#############',
  '#############',
]
const CATS = [SITTING, WALKING, SLEEPING]

const CLOUD_CAT = [
  '...............#...#',
  '...............##.##',
  '....######.....#####',
  '..###########.######',
  '.###################',
  '####################',
  '####################',
]

/** Números pseudoaleatorios con semilla (mulberry32): cada pintado sale idéntico. */
function createRandom(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function paintCatBackdrop(canvas: HTMLCanvasElement, width: number, height: number, theme: Theme) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const colors = PALETTES[theme]
  const w = Math.ceil(width / PIXEL)
  const h = Math.ceil(height / PIXEL)
  canvas.width = w
  canvas.height = h
  canvas.style.width = `${w * PIXEL}px`
  canvas.style.height = `${h * PIXEL}px`

  const rect = (x: number, y: number, rw: number, rh: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, rw, rh)
  }
  const sprite = (rows: string[], x: number, y: number, inks: Record<string, string>, flip = false) => {
    rows.forEach((row, dy) => {
      for (let i = 0; i < row.length; i++) {
        const ink = inks[row[flip ? row.length - 1 - i : i]]
        if (ink) rect(x + i, y + dy, 1, 1, ink)
      }
    })
  }

  // Cielo: pocos colores mezclados con tramado ordenado.
  for (let y = 0; y < h; y++) {
    const level = (y / h) ** 1.2 * (colors.sky.length - 1)
    const base = Math.floor(level)
    for (let x = 0; x < w; x++) {
      const threshold = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16
      rect(x, y, 1, 1, colors.sky[Math.min(colors.sky.length - 1, base + (level - base > threshold ? 1 : 0))])
    }
  }

  if (theme === 'dark') paintStars(w, h, rect)

  // Luna o sol con orejas de gato.
  const orbX = Math.round(w * 0.8)
  const orbY = Math.round(h * 0.2)
  const radius = 11
  for (let i = 0; i < 8; i++) {
    rect(orbX - 10, orbY - 15 + i, i + 1, 1, colors.orb)
    rect(orbX + 10 - i, orbY - 15 + i, i + 1, 1, colors.orb)
  }
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      const d = x * x + y * y
      if (d > radius * (radius + 1)) continue
      // Sombra en media luna, abajo a la izquierda.
      rect(orbX + x, orbY + y, 1, 1, (x - 3) ** 2 + (y + 3) ** 2 > radius * radius ? colors.orbShade : colors.orb)
    }
  }

  if (theme === 'light') paintClouds(w, h, sprite)

  // Dos filas de tejados. Miden lo mismo en toda pantalla y asoman por encima de la barra de pestañas.
  const random = createRandom(13)
  colors.roofs.forEach((color, row) => {
    const front = row === 1
    let cat = front ? 1 : 0
    for (let x = -Math.floor(random() * 16); x < w; ) {
      const flat = 16 + Math.floor(random() * 10)
      const rise = 5 + Math.floor(random() * 4)
      const top = h - (front ? 30 : 50) - Math.floor(random() * 8)
      const houseWidth = flat + rise * 2
      for (let i = 0; i < rise; i++) rect(x + rise - i, top + i, flat + i * 2, 1, color)
      rect(x, top + rise, houseWidth, h - top - rise, color)

      const roll = random()
      const shift = random()
      const rows = CATS[cat % CATS.length]
      const catX = x + rise + Math.floor(shift * (flat - rows[0].length))
      // Ningún gato queda cortado por el borde de la pantalla.
      if (roll < 0.62 && catX > 0 && catX + rows[0].length < w) {
        cat++
        sprite(rows, catX, top - rows.length, { '#': color, o: colors.eyes, h: colors.horns }, shift > 0.5)
      } else {
        rect(x + rise + 3, top - 5, 4, 5, color) // chimenea
        rect(x + rise + 2, top - 6, 6, 1, color)
      }
      if (front) {
        for (const at of [0.25, 0.65]) {
          if (random() < 0.6) rect(x + Math.floor(houseWidth * at), top + rise + 3, 3, 3, colors.window)
        }
      }
      x += houseWidth + (front ? 0 : 2)
    }
  })
}

type Rect = (x: number, y: number, w: number, h: number, color: string) => void
type Sprite = (rows: string[], x: number, y: number, inks: Record<string, string>, flip?: boolean) => void

function paintStars(w: number, h: number, rect: Rect) {
  const random = createRandom(21)
  for (let n = 0; n < (w * h) / 190; n++) {
    const x = Math.floor(random() * w)
    const y = Math.floor(random() ** 1.5 * h * 0.8)
    const kind = random()
    rect(x, y, 1, 1, STARS[kind < 0.6 ? 0 : kind < 0.9 ? 1 : 2])
  }
}

function paintClouds(w: number, h: number, sprite: Sprite) {
  const random = createRandom(5)
  const columns = Math.max(2, Math.round(w / 70))
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < columns; column++) {
      // Una de cada dos celdas, para que el cielo respire.
      const x = Math.floor(((column + random() * 0.6) / columns) * w)
      const y = Math.floor(h * (0.07 + row * 0.2 + random() * 0.08))
      if ((row + column) % 2) continue
      const flip = random() < 0.5
      sprite(CLOUD_CAT, x, y, { '#': CLOUD.light }, flip)
      sprite(CLOUD_CAT.slice(-2), x, y + CLOUD_CAT.length - 2, { '#': CLOUD.shade }, flip)
    }
  }
}
