<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { guessCoat, type CoatType } from '../lib/coat'
  import { detectCat, loadDetector, type CatDetection } from '../lib/detector'
  import { captureVideoFrame, catPixels, fileToCanvas } from '../lib/image'
  import ResultCard from './ResultCard.svelte'

  let { onSaved }: { onSaved: () => void } = $props()

  let video: HTMLVideoElement
  let fileInput: HTMLInputElement
  let stream: MediaStream | null = null
  let destroyed = false

  let status = $state<'starting' | 'live' | 'unavailable'>('starting')
  let modelState = $state<'loading' | 'ready' | 'error'>('loading')
  let busy = $state(false)
  let error = $state('')
  let flash = $state(false)
  let result = $state<{ canvas: HTMLCanvasElement; detection: CatDetection; coatGuess: CoatType | null } | null>(null)

  onMount(() => {
    void startCamera()
    // Precalentar el detector para que la primera foto no espere la descarga del modelo.
    loadDetector()
      .then(() => (modelState = 'ready'))
      .catch((err) => {
        console.error(err)
        modelState = 'error'
      })
  })

  onDestroy(() => {
    destroyed = true
    stopCamera()
  })

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      status = 'unavailable'
      return
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      })
      if (destroyed) {
        s.getTracks().forEach((t) => t.stop())
        return
      }
      stream = s
      video.srcObject = s
      await video.play()
      status = 'live'
    } catch (err) {
      console.warn('Cámara no disponible', err)
      status = 'unavailable'
    }
  }

  function stopCamera() {
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
  }

  async function analyze(canvas: HTMLCanvasElement) {
    busy = true
    error = ''
    try {
      const detection = await detectCat(canvas)
      const coatGuess = detection.bbox ? guessCoat(catPixels(canvas, detection.bbox)) : null
      result = { canvas, detection, coatGuess }
      modelState = 'ready'
    } catch (err) {
      console.error(err)
      error = 'No se pudo analizar la foto. ¿Tienes conexión? La primera vez hay que descargar el modelo.'
    } finally {
      busy = false
    }
  }

  function shoot() {
    if (busy) return
    if (status !== 'live') {
      fileInput.click()
      return
    }
    flash = true
    setTimeout(() => (flash = false), 150)
    void analyze(captureVideoFrame(video))
  }

  async function onFile() {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file) return
    try {
      await analyze(await fileToCanvas(file))
    } catch {
      error = 'No se pudo abrir esa imagen.'
    }
  }

  function closeResult(saved: boolean) {
    result = null
    if (saved) onSaved()
  }
</script>

<!-- Oscuro mientras hay vídeo, porque los controles van encima; sin cámara se ve el fondo de la app. -->
<div class="camera" class:video={status !== 'unavailable'} data-theme={status === 'unavailable' ? undefined : 'dark'}>
  <!-- svelte-ignore a11y_media_has_caption -->
  <video bind:this={video} playsinline muted autoplay class:hidden={status !== 'live'}></video>

  {#if status === 'starting'}
    <p class="placeholder muted">Abriendo la cámara…</p>
  {:else if status === 'unavailable'}
    <div class="placeholder">
      <p>📷 No hay acceso a la cámara.</p>
      <p class="muted">Revisa los permisos del navegador, o toca el botón para elegir una foto.</p>
    </div>
  {/if}

  {#if flash}<div class="flash"></div>{/if}

  <div class="top">
    {#if modelState === 'loading'}
      <span class="pill" role="status">Preparando el detector…</span>
    {:else if modelState === 'error'}
      <span class="pill warn" role="status">Detector sin cargar: se reintentará al disparar</span>
    {/if}
  </div>

  {#if error}<p class="toast" role="alert">{error}</p>{/if}

  <div class="controls">
    <button class="side" onclick={() => fileInput.click()} aria-label="Elegir de la galería">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="2" />
        <path d="M21 16l-5-5-8 8" />
      </svg>
    </button>
    <button class="shutter" onclick={shoot} disabled={busy} aria-label="Tomar foto">
      {#if busy}<span class="spinner"></span>{/if}
    </button>
    <span class="side"></span>
  </div>

  <input
    bind:this={fileInput}
    type="file"
    accept="image/*"
    capture="environment"
    onchange={onFile}
    hidden
  />
</div>

{#if result}
  <ResultCard canvas={result.canvas} detection={result.detection} coatGuess={result.coatGuess} onClose={closeResult} />
{/if}

<style>
  .camera {
    position: relative;
    height: 100%;
    color: var(--misty-text-1);
    overflow: hidden;
  }

  .camera.video {
    background: var(--misty-color-black);
  }

  video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .hidden {
    visibility: hidden;
  }

  .placeholder {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 32px;
    margin: 0;
  }

  .placeholder p {
    margin: 4px 0;
  }

  .flash {
    position: absolute;
    inset: 0;
    background: var(--misty-color-white);
    opacity: 0.7;
  }

  .top {
    position: absolute;
    top: calc(var(--safe-top) + 12px);
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
  }

  .pill {
    background: var(--misty-surface-popup);
    padding: 6px 12px;
    border-radius: var(--misty-radius-pill);
    font-size: var(--misty-font-size-sm);
  }

  .pill.warn {
    color: var(--misty-warning-text);
  }

  .toast {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: calc(var(--tabbar-h) + var(--safe-bottom) + 120px);
    margin: 0;
    padding: 12px;
    border-radius: var(--misty-radius-md);
    border: 1px solid var(--misty-danger-icon);
    background: var(--misty-surface-popup);
    color: var(--misty-danger-text);
    text-align: center;
    font-size: var(--misty-font-size-md);
  }

  .controls {
    position: absolute;
    left: 0;
    right: 0;
    bottom: calc(var(--tabbar-h) + var(--safe-bottom) + 24px);
    display: flex;
    align-items: center;
    justify-content: space-evenly;
  }

  .side {
    width: 52px;
    height: 52px;
    border-radius: 50%;
    border: none;
    background: var(--misty-surface-popup);
    display: grid;
    place-items: center;
  }

  span.side {
    background: none;
  }

  .side svg {
    width: 26px;
    height: 26px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linejoin: round;
  }

  .shutter {
    width: 78px;
    height: 78px;
    border-radius: 50%;
    border: 5px solid var(--misty-color-white);
    background: var(--misty-accent-6);
    display: grid;
    place-items: center;
    transition: transform var(--misty-motion-duration-fast) var(--misty-motion-easing-standard);
  }

  .shutter:active {
    transform: scale(0.92);
  }

  .spinner {
    width: 28px;
    height: 28px;
    border: 3px solid color-mix(in srgb, var(--misty-text-on-accent) 40%, transparent);
    border-top-color: var(--misty-text-on-accent);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
