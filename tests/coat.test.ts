import { describe, expect, it } from 'vitest'
import { classifyPixel, coatFromFractions, colorFractions, guessCoat, rgbToHsv } from '../src/lib/coat'

type RGB = [number, number, number]

const WHITE: RGB = [240, 238, 235]
const BLACK: RGB = [20, 18, 22]
const GRAY: RGB = [128, 128, 132]
const ORANGE: RGB = [220, 130, 50]
const BROWN: RGB = [110, 80, 50]

/** Buffer RGBA con `n` píxeles de cada color indicado. */
function pixels(...parts: [RGB, number][]): Uint8ClampedArray {
  const total = parts.reduce((s, [, n]) => s + n, 0)
  const out = new Uint8ClampedArray(total * 4)
  let i = 0
  for (const [[r, g, b], n] of parts) {
    for (let k = 0; k < n; k++, i += 4) out.set([r, g, b, 255], i)
  }
  return out
}

describe('rgbToHsv', () => {
  it('convierte colores básicos', () => {
    expect(rgbToHsv(255, 0, 0)).toEqual([0, 1, 1])
    expect(rgbToHsv(0, 0, 0)).toEqual([0, 0, 0])
    const [h] = rgbToHsv(0, 0, 255)
    expect(h).toBe(240)
  })
})

describe('classifyPixel', () => {
  it.each([
    [WHITE, 'blanco'],
    [BLACK, 'negro'],
    [GRAY, 'gris'],
    [ORANGE, 'naranja'],
    [[130, 85, 50], 'naranja'], // naranja en sombra
    [BROWN, 'otro'],
  ] as const)('%j → %s', (rgb, expected) => {
    expect(classifyPixel(...rgb)).toBe(expected)
  })
})

describe('guessCoat', () => {
  it.each([
    ['negro', pixels([BLACK, 90], [WHITE, 10])],
    ['blanco', pixels([WHITE, 95], [ORANGE, 5])],
    ['gris', pixels([GRAY, 80], [BROWN, 20])],
    ['naranja', pixels([ORANGE, 75], [WHITE, 25])],
    ['esmoquin', pixels([BLACK, 55], [WHITE, 45])],
    ['carey', pixels([BLACK, 50], [ORANGE, 40], [BROWN, 10])],
    ['tricolor', pixels([WHITE, 50], [ORANGE, 25], [BLACK, 25])],
    ['atigrado', pixels([BROWN, 50], [GRAY, 30], [BLACK, 20])],
  ] as const)('%s', (expected, data) => {
    expect(guessCoat(data)).toBe(expected)
  })

  it('un buffer vacío no rompe y cae en atigrado', () => {
    expect(colorFractions(new Uint8ClampedArray())).toEqual({ blanco: 0, negro: 0, gris: 0, naranja: 0, otro: 0 })
    expect(coatFromFractions({ blanco: 0, negro: 0, gris: 0, naranja: 0, otro: 0 })).toBe('atigrado')
  })
})
