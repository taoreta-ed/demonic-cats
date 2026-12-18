// Detección de gatos en el navegador con MediaPipe (EfficientDet-Lite0, entrenado con COCO,
// que incluye la clase "cat"). El wasm se sirve desde /mediapipe y el modelo se descarga
// la primera vez desde Google; el service worker los deja en caché para las siguientes.
import type { ObjectDetector } from '@mediapipe/tasks-vision'
import type { BBox } from './types'

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite'

export interface CatDetection {
  /** Probabilidad (0–1) de que haya un gato. 0 si no se detectó ninguno. */
  confidence: number
  /** Recuadro normalizado del gato más probable, o null. */
  bbox: BBox | null
}

let detectorPromise: Promise<ObjectDetector> | null = null

/** Carga el detector una sola vez (se puede llamar antes para precalentarlo). */
export function loadDetector(): Promise<ObjectDetector> {
  detectorPromise ??= (async () => {
    const { FilesetResolver, ObjectDetector } = await import('@mediapipe/tasks-vision')
    const fileset = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}mediapipe`)
    return ObjectDetector.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL },
      runningMode: 'IMAGE',
      // Umbral bajo para poder mostrar también porcentajes pequeños ("no parece un gato").
      scoreThreshold: 0.05,
      maxResults: 10,
    })
  })().catch((err) => {
    detectorPromise = null // permite reintentar (por ejemplo, si no había red)
    throw err
  })
  return detectorPromise
}

export async function detectCat(image: HTMLCanvasElement): Promise<CatDetection> {
  const detector = await loadDetector()
  const { detections } = detector.detect(image)

  let best: CatDetection = { confidence: 0, bbox: null }
  for (const d of detections) {
    const cat = d.categories.find((c) => c.categoryName === 'cat')
    if (!cat || cat.score <= best.confidence || !d.boundingBox) continue
    const { originX, originY, width, height } = d.boundingBox
    best = {
      confidence: cat.score,
      bbox: {
        x: originX / image.width,
        y: originY / image.height,
        width: width / image.width,
        height: height / image.height,
      },
    }
  }
  return best
}
