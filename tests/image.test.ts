import { describe, expect, it } from 'vitest'
import { fitWithin, squareAround } from '../src/lib/image'

describe('fitWithin', () => {
  it('reduce manteniendo la proporción', () => {
    expect(fitWithin(4000, 3000, 1024)).toEqual({ width: 1024, height: 768 })
    expect(fitWithin(1080, 1920, 1024)).toEqual({ width: 576, height: 1024 })
  })

  it('no agranda imágenes pequeñas', () => {
    expect(fitWithin(640, 480, 1024)).toEqual({ width: 640, height: 480 })
  })
})

describe('squareAround', () => {
  it('sin recuadro usa el cuadrado central', () => {
    expect(squareAround(1600, 1200, null)).toEqual({ x: 200, y: 0, side: 1200 })
  })

  it('se centra en el gato y no se sale de la imagen', () => {
    const sq = squareAround(1000, 1000, { x: 0.8, y: 0.8, width: 0.2, height: 0.2 })
    expect(sq.side).toBeCloseTo(230)
    expect(sq.x + sq.side).toBeLessThanOrEqual(1000)
    expect(sq.y + sq.side).toBeLessThanOrEqual(1000)
  })
})
