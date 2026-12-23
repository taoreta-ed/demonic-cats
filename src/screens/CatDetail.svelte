<script lang="ts">
  import { onMount } from 'svelte'
  import CoatBadge from '../components/CoatBadge.svelte'
  import CoatPicker from '../components/CoatPicker.svelte'
  import Field from '../components/Field.svelte'
  import { auth } from '../lib/auth.svelte'
  import { deleteCat, imageUrls, updateCat, type Cat } from '../lib/cats'
  import { COAT_INFO, type CoatType } from '../lib/coat'

  let { cat, onClose }: { cat: Cat; onClose: (changed: boolean) => void } = $props()

  const isOwner = cat.source === 'local' || cat.user_id === auth.session?.user.id

  let photoUrl = $state('')
  let editing = $state(false)
  let name = $state(cat.name)
  let coat = $state<CoatType>(cat.coat_type)
  let busy = $state(false)
  let error = $state('')

  onMount(async () => {
    try {
      photoUrl = (await imageUrls([cat], 'photo')).get(cat.id) ?? ''
    } catch {
      error = 'No se pudo cargar la foto.'
    }
  })

  async function save(e: SubmitEvent) {
    e.preventDefault()
    busy = true
    error = ''
    try {
      await updateCat(cat, { name: name.trim() || cat.name, coat_type: coat })
      onClose(true)
    } catch (err) {
      error = err instanceof Error ? err.message : 'No se pudo guardar'
      busy = false
    }
  }

  async function remove() {
    if (!confirm(`¿Borrar a ${cat.name}? No se puede deshacer.`)) return
    busy = true
    try {
      await deleteCat(cat)
      onClose(true)
    } catch (err) {
      error = err instanceof Error ? err.message : 'No se pudo borrar'
      busy = false
    }
  }

  const date = new Date(cat.created_at).toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' })
</script>

<div class="detail" role="dialog" aria-modal="true" aria-label={cat.name}>
  <button class="close" onclick={() => onClose(false)} aria-label="Cerrar">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
  </button>

  <div class="photo">
    {#if photoUrl}<img src={photoUrl} alt={cat.name} />{/if}
  </div>

  <misty-surface>
    {#if editing}
      <form class="body" onsubmit={save}>
        <Field label="Nombre" maxlength={40} bind:value={name} />
        <CoatPicker bind:value={coat} />
        <div class="actions">
          <misty-button variant="glass" size="lg" onclick={() => (editing = false)} disabled={busy}>Cancelar</misty-button>
          <misty-button type="submit" size="lg" disabled={busy}>Guardar cambios</misty-button>
        </div>
      </form>
    {:else}
      <div class="body">
        <h2>{cat.name}</h2>
        <div class="meta">
          <CoatBadge coat={cat.coat_type} />
          <misty-badge variant="accent">🐾 {Math.round(cat.confidence * 100)}% gato</misty-badge>
        </div>
        <p class="muted">
          {date}{#if cat.author}&nbsp;· encontrado por {cat.author}{/if}
        </p>
        {#if cat.coat_guess && cat.coat_guess !== cat.coat_type}
          <p class="muted small">La app sugirió «{COAT_INFO[cat.coat_guess].label}».</p>
        {/if}
        {#if isOwner}
          <div class="actions">
            <misty-button class="danger" variant="tinted" size="lg" onclick={remove} disabled={busy}>Borrar</misty-button>
            <misty-button variant="glass" size="lg" onclick={() => (editing = true)} disabled={busy}>Editar</misty-button>
          </div>
        {/if}
      </div>
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </misty-surface>
</div>

<style>
  .detail {
    position: fixed;
    inset: 0;
    z-index: 30;
    overflow-y: auto;
    animation: fade 0.2s ease-out;
  }

  .close {
    position: fixed;
    top: calc(var(--safe-top) + 12px);
    right: 12px;
    z-index: 1;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: none;
    display: grid;
    place-items: center;
    background: var(--misty-surface-popup);
  }

  .close svg {
    width: 20px;
    height: 20px;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }

  .photo {
    background: var(--misty-color-black);
    min-height: 40dvh;
    display: grid;
    place-items: center;
  }

  .photo img {
    width: 100%;
    max-height: 65dvh;
    object-fit: contain;
  }

  misty-surface {
    max-width: 520px;
    margin: 16px auto calc(var(--safe-bottom) + 24px);
    padding: 0 16px;
  }

  .body {
    display: grid;
    gap: 12px;
  }

  h2 {
    font-size: 26px;
  }

  .meta {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  p {
    margin: 0;
  }

  .actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 8px;
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
  }
</style>
