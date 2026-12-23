<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import CoatPicker from '../components/CoatPicker.svelte'
  import Field from '../components/Field.svelte'
  import { auth, dataMode } from '../lib/auth.svelte'
  import { saveCat, suggestName } from '../lib/cats'
  import type { CoatType } from '../lib/coat'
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
      <div class="meter" role="meter" aria-label="Probabilidad" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}>
        <div class="fill" style:width="{percent}%"></div>
      </div>
      <span class="percent">{percent}%</span>
    </div>

    <div class="name-row">
      <Field label="Nombre" maxlength={40} bind:value={name} />
      <misty-button variant="glass" size="lg" onclick={() => (name = suggestName())}>
        <span aria-hidden="true">🎲</span><span class="sr-only">Otro nombre al azar</span>
      </misty-button>
    </div>

    <CoatPicker bind:value={coat} suggested={coatGuess} />

    {#if mode === 'local'}
      <p class="muted small">Modo invitado: se guardará solo en este dispositivo.</p>
    {/if}
    {#if error}<p class="error small" role="alert">{error}</p>{/if}

    <div class="actions">
      <misty-button variant="glass" size="lg" onclick={() => onClose(false)} disabled={saving}>Descartar</misty-button>
      <misty-button size="lg" onclick={save} disabled={saving || !previewUrl}>
        {saving ? 'Guardando…' : isCat ? 'Guardar' : 'Guardar igual'}
      </misty-button>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 20;
    background: color-mix(in srgb, var(--misty-color-black) 55%, transparent);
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
    background: var(--misty-surface-popup);
    -webkit-backdrop-filter: blur(16px) saturate(var(--misty-glass-saturate));
    backdrop-filter: blur(16px) saturate(var(--misty-glass-saturate));
    border-radius: var(--misty-radius-lg) var(--misty-radius-lg) 0 0;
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
    border-radius: var(--misty-radius-md);
    overflow: hidden;
    background: var(--misty-color-black);
  }

  .photo img {
    width: 100%;
    height: 100%;
    display: block;
  }

  .bbox {
    position: absolute;
    border: 3px solid var(--misty-accent-5);
    border-radius: var(--misty-radius-sm);
    box-shadow: 0 0 0 9999px color-mix(in srgb, var(--misty-color-black) 25%, transparent);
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
    border-radius: var(--misty-radius-pill);
    background: var(--misty-fill-4);
    overflow: hidden;
  }

  .fill {
    height: 100%;
    background: var(--misty-warning-icon);
    border-radius: inherit;
    animation: grow 0.8s ease-out;
  }

  .yes .fill {
    background: var(--misty-success-icon);
  }

  .percent {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .name-row {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: end;
    gap: 8px;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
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
