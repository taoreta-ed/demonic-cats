import type { BBox } from './types'

/** Escala (w, h) para que el lado mayor no pase de `max`, sin agrandar. */
export function fitWithin(w: number, h: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(w, h))
  return { width: Math.round(w * scale), height: Math.round(h * scale) }
}

/** Cuadrado (en px de la imagen) centrado en el gato, o en la imagen si no hay recuadro. */
export function squareAround(imgW: number, imgH: number, bbox: BBox | null) {
  const side = Math.min(
    imgW,
    imgH,
    bbox ? Math.max(bbox.width * imgW, bbox.height * imgH) * 1.15 : Infinity,
  )
  const cx = bbox ? (bbox.x + bbox.width / 2) * imgW : imgW / 2
  const cy = bbox ? (bbox.y + bbox.height / 2) * imgH : imgH / 2
  const x = Math.min(Math.max(cx - side / 2, 0), imgW - side)
  const y = Math.min(Math.max(cy - side / 2, 0), imgH - side)
  return { x, y, side }
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

function ctx2d(c: HTMLCanvasElement) {
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D no disponible')
  return ctx
}

/** Fotograma actual del video como canvas (máx. 1600 px). */
export function captureVideoFrame(video: HTMLVideoElement): HTMLCanvasElement {
  const { width, height } = fitWithin(video.videoWidth, video.videoHeight, 1600)
  const c = makeCanvas(width, height)
  ctx2d(c).drawImage(video, 0, 0, width, height)
  return c
}

/** Archivo de imagen (galería o cámara nativa) como canvas, respetando la orientación EXIF. */
export async function fileToCanvas(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const { width, height } = fitWithin(bitmap.width, bitmap.height, 1600)
  const c = makeCanvas(width, height)
  ctx2d(c).drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return c
}

function toBlob(c: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => c.toBlob(resolve, type, quality))
}

/** Codifica en WebP; si el navegador no sabe (Safari antiguo), en JPEG. */
async function encode(c: HTMLCanvasElement, quality: number): Promise<Blob> {
  const webp = await toBlob(c, 'image/webp', quality)
  if (webp && webp.type === 'image/webp') return webp
  const jpeg = await toBlob(c, 'image/jpeg', quality)
  if (!jpeg) throw new Error('No se pudo codificar la imagen')
  return jpeg
}

/** Foto para guardar: lado mayor de 1024 px. */
export async function photoBlob(src: HTMLCanvasElement): Promise<Blob> {
  const { width, height } = fitWithin(src.width, src.height, 1024)
  const c = makeCanvas(width, height)
  ctx2d(c).drawImage(src, 0, 0, width, height)
  return encode(c, 0.82)
}

/** Miniatura cuadrada de 320 px centrada en el gato. */
export async function thumbBlob(src: HTMLCanvasElement, bbox: BBox | null): Promise<Blob> {
  const { x, y, side } = squareAround(src.width, src.height, bbox)
  const c = makeCanvas(320, 320)
  ctx2d(c).drawImage(src, x, y, side, side, 0, 0, 320, 320)
  return encode(c, 0.8)
}

/**
 * Píxeles RGBA de la zona central del gato, reducida a `size`×`size`.
 * Se recorta un margen (`inset`) para dejar fuera el fondo que suele quedar en los bordes.
 */
export function catPixels(src: HTMLCanvasElement, bbox: BBox, inset = 0.15, size = 64): Uint8ClampedArray {
  const bx = (bbox.x + bbox.width * inset) * src.width
  const by = (bbox.y + bbox.height * inset) * src.height
  const bw = Math.max(1, bbox.width * (1 - 2 * inset) * src.width)
  const bh = Math.max(1, bbox.height * (1 - 2 * inset) * src.height)
  const c = makeCanvas(size, size)
  const ctx = ctx2d(c)
  ctx.drawImage(src, bx, by, bw, bh, 0, 0, size, size)
  return ctx.getImageData(0, 0, size, size).data
}

export function extensionFor(blob: Blob): 'webp' | 'jpg' {
  return blob.type === 'image/webp' ? 'webp' : 'jpg'
}
