export type Tab = 'camera' | 'collection'

/** Recuadro normalizado (0–1) respecto a la imagen. */
export interface BBox {
  x: number
  y: number
  width: number
  height: number
}
