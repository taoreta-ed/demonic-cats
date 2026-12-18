// Copia el runtime WebAssembly de MediaPipe a public/ para servirlo desde
// el mismo dominio (funciona sin CDN y el service worker lo puede cachear).
import { copyFileSync, mkdirSync } from 'node:fs'

const src = new URL('../node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url)
const dest = new URL('../public/mediapipe/', import.meta.url)

mkdirSync(dest, { recursive: true })
for (const file of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  copyFileSync(new URL(file, src), new URL(file, dest))
}
console.log('MediaPipe wasm copiado a public/mediapipe/')
