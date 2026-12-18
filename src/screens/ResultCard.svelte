<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { auth, dataMode } from '../lib/auth.svelte'
  import { saveCat, suggestName } from '../lib/cats'
  import { COAT_INFO, COAT_TYPES, type CoatType } from '../lib/coat'
  import type { CatDetection } from '../lib/detector'
  import { photoBlob, thumbBlob } from '../lib/image'

  let {
    canvas,
    detection,
    coatGuess,
    onClose,
  }: {
    canvas: HTMLCanvasElement
    detection: CatDetection
    coatGuess: CoatType | null
    onClose: (saved: boolean) => void
  } = $props()

  const mode = dataMode()
  const percent = Math.round(detection.confidence * 100)
  const isCat = detection.confidence >= 0.5

  let name = $state(suggestName())
  let coat = $state<CoatType>(coatGuess ?? 'atigrado')
  let previewUrl = $state('')
  let blobs: Promise<[Blob, Blob]> | null = null
  let saving = $state(false)
  let error = $state('')

  onMount(() => {
    blobs = Promise.all([photoBlob(canvas), thumbBlob(canvas, detection.bbox)])
    blobs.then(([photo]) => (previewUrl = URL.createObjectURL(photo)))
  })

  onDestroy(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
  })

  async function save() {
    if (!blobs) return
    saving = true
    error = ''
    try {
      const [photo, thumb] = await blobs
      await saveCat(
        mode,
        {
          name: name.trim() || suggestName(),
          coat_type: coat,
          coat_guess: coatGuess,
          confidence: detection.confidence,
          bbox: detection.bbox,
          photo,
          thumb,
        },
        auth.session?.user.id ?? null,
      )
      onClose(true)
    } catch (err) {
      console.error(err)
      error = err instanceof Error ? err.message : 'No se pudo guardar'
    } finally {
      saving = false
    }
  }
</script>

<div class="overlay" role="dialog" aria-modal="true" aria-label="Resultado">
  <div class="card">
    <!-- El contenedor mide exactamente lo que la foto, para que el recuadro (en %) coincida. -->
    <div
      class="photo"
      style:aspect-ratio="{canvas.width} / {canvas.height}"
      style:width="min(100%, calc(42dvh * {canvas.width / canvas.height}))"
    >
      {#if previewUrl}<img src={previewUrl} alt="Foto tomada" />{/if}
      {#if detection.bbox}
        <div
          class="bbox"
          style:left="{detection.bbox.x * 100}%"
          style:top="{detection.bbox.y * 100}%"
          style:width="{detection.bbox.width * 100}%"
          style:height="{detection.bbox.height * 100}%"
        ></div>
      {/if}
    </div>

    <div class="verdict" class:yes={isCat}>
      {#if isCat}
        <h2>¡Gato detectado!</h2>
      {:else if detection.confidence > 0}
        <h2>Mmm… ¿es un gato? 🤔</h2>
      {:else}
        <h2>Esto no parece un gato 🤔</h2>
      {/if}
      <div class="meter" aria-label="Probabilidad {percent}%">
        <div class="fill" style:width="{percent}%"></div>
      </div>
      <span class="percent">{percent}%</span>
    </div>

    <label for="cat-name">Nombre</label>
    <div class="name-row">
      <input id="cat-name" maxlength="40" bind:value={name} />
      <button class="btn" onclick={() => (name = suggestName())} aria-label="Otro nombre al azar">🎲</button>
    </div>

    <span class="label">
      Tipo {#if coatGuess}<span class="muted">(sugerido: {COAT_INFO[coatGuess].label})</span>{/if}
    </span>
    <div class="coats">
      {#each COAT_TYPES as type (type)}
        <button class="coat" class:selected={coat === type} onclick={() => (coat = type)}>
          <span class="swatch" style:background={COAT_INFO[type].color}></span>
          {COAT_INFO[type].label}
        </button>
      {/each}
    </div>

    {#if mode === 'local'}
      <p class="muted small">Modo invitado: se guardará solo en este dispositivo.</p>
    {/if}
    {#if error}<p class="error small">{error}</p>{/if}

    <div class="actions">
      <button class="btn" onclick={() => onClose(false)} disabled={saving}>Descartar</button>
      <button class="btn btn-primary" onclick={save} disabled={saving || !previewUrl}>
        {saving ? 'Guardando…' : isCat ? 'Guardar' : 'Guardar igual'}
      </button>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 20;
    background: rgba(0, 0, 0, 0.7);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    animation: fade 0.2s ease-out;
  }

  .card {
    width: 100%;
    max-width: 480px;
    max-height: 100dvh;
    overflow-y: auto;
    background: var(--surface);
    border-radius: 24px 24px 0 0;
    padding: calc(var(--safe-top) + 16px) 16px calc(var(--safe-bottom) + 16px);
    display: flex;
    flex-direction: column;
    gap: 10px;
    animation: rise 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }

  .card > :global(*) {
    flex-shrink: 0;
  }

  .photo {
    position: relative;
    margin: 0 auto;
    border-radius: 16px;
    overflow: hidden;
    background: #000;
  }

  .photo img {
    width: 100%;
    height: 100%;
    display: block;
  }

  .bbox {
    position: absolute;
    border: 3px solid var(--accent);
    border-radius: 8px;
    box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.25);
  }

  .verdict {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 6px 12px;
  }

  .verdict h2 {
    grid-column: 1 / -1;
    font-size: 22px;
  }

  .meter {
    height: 10px;
    border-radius: 999px;
    background: var(--surface-2);
    overflow: hidden;
  }

  .fill {
    height: 100%;
    background: var(--warn);
    border-radius: inherit;
    animation: grow 0.8s ease-out;
  }

  .yes .fill {
    background: var(--ok);
  }

  .percent {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  label,
  .label {
    font-size: 13px;
    color: var(--muted);
    margin-top: 4px;
  }

  .name-row {
    display: flex;
    gap: 8px;
  }

  .coats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }

  .coat {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    font-size: 13px;
  }

  .coat.selected {
    border-color: var(--accent);
    background: rgba(255, 77, 109, 0.15);
  }

  .swatch {
    width: 16px;
    height: 16px;
    flex: none;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.25);
  }

  .small {
    font-size: 13px;
    margin: 0;
  }

  .actions {
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: 8px;
    margin-top: 6px;
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }

  @keyframes rise {
    from {
      transform: translateY(100%);
    }
  }

  @keyframes grow {
    from {
      width: 0;
    }
  }
</style>
