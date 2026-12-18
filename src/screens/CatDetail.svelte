<script lang="ts">
  import { onMount } from 'svelte'
  import CoatBadge from '../components/CoatBadge.svelte'
  import { auth } from '../lib/auth.svelte'
  import { deleteCat, imageUrls, updateCat, type Cat } from '../lib/cats'
  import { COAT_INFO, COAT_TYPES, type CoatType } from '../lib/coat'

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

  async function save() {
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
  <button class="close" onclick={() => onClose(false)} aria-label="Cerrar">✕</button>

  <div class="photo">
    {#if photoUrl}<img src={photoUrl} alt={cat.name} />{/if}
  </div>

  <div class="body">
    {#if editing}
      <label for="edit-name">Nombre</label>
      <input id="edit-name" maxlength="40" bind:value={name} />
      <label for="edit-coat">Tipo</label>
      <select id="edit-coat" bind:value={coat}>
        {#each COAT_TYPES as type (type)}
          <option value={type}>{COAT_INFO[type].label}</option>
        {/each}
      </select>
      <div class="actions">
        <button class="btn" onclick={() => (editing = false)} disabled={busy}>Cancelar</button>
        <button class="btn btn-primary" onclick={save} disabled={busy}>Guardar cambios</button>
      </div>
    {:else}
      <h2>{cat.name}</h2>
      <div class="meta">
        <CoatBadge coat={cat.coat_type} size="md" />
        <span class="pill">🐾 {Math.round(cat.confidence * 100)}% gato</span>
      </div>
      <p class="muted">
        {date}{#if cat.author}&nbsp;· encontrado por {cat.author}{/if}
      </p>
      {#if cat.coat_guess && cat.coat_guess !== cat.coat_type}
        <p class="muted small">La app sugirió «{COAT_INFO[cat.coat_guess].label}».</p>
      {/if}
      {#if isOwner}
        <div class="actions">
          <button class="btn btn-danger" onclick={remove} disabled={busy}>Borrar</button>
          <button class="btn" onclick={() => (editing = true)} disabled={busy}>Editar</button>
        </div>
      {/if}
    {/if}
    {#if error}<p class="error">{error}</p>{/if}
  </div>
</div>

<style>
  .detail {
    position: fixed;
    inset: 0;
    z-index: 30;
    background: var(--bg);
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
    background: rgba(0, 0, 0, 0.55);
    font-size: 18px;
  }

  .photo {
    background: #000;
    min-height: 40dvh;
    display: grid;
    place-items: center;
  }

  .photo img {
    width: 100%;
    max-height: 65dvh;
    object-fit: contain;
  }

  .body {
    padding: 20px 20px calc(var(--safe-bottom) + 24px);
    display: grid;
    gap: 10px;
    max-width: 520px;
    margin: 0 auto;
  }

  h2 {
    font-size: 26px;
  }

  .meta {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .pill {
    background: var(--surface-2);
    border-radius: 999px;
    padding: 4px 12px;
    font-size: 14px;
  }

  p {
    margin: 0;
  }

  .small {
    font-size: 13px;
  }

  label {
    font-size: 13px;
    color: var(--muted);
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
