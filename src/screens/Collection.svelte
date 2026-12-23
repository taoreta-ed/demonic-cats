<script lang="ts">
  import CoatBadge from '../components/CoatBadge.svelte'
  import InstallSteps from '../components/InstallSteps.svelte'
  import { auth, dataMode, refreshProfile, setGuest, signOut } from '../lib/auth.svelte'
  import { imageUrls, listFeed, listMine, type Cat } from '../lib/cats'
  import { COAT_INFO, COAT_TYPES } from '../lib/coat'
  import { isConfigured } from '../lib/supabase'
  import { setTheme, theme } from '../lib/theme.svelte'

  let { version, onOpen }: { version: number; onOpen: (cat: Cat) => void } = $props()

  const mode = $derived(dataMode())
  let view = $state<'mine' | 'friends'>('mine')
  let cats = $state<Cat[]>([])
  let thumbs = $state(new Map<string, string>())
  let loading = $state(true)
  let error = $state('')
  let showAccount = $state(false)
  let checking = $state(false)

  // Primer gato de cada tipo (el más antiguo) para las casillas de la pokédex.
  const dex = $derived.by(() => {
    const first = new Map<string, Cat>()
    if (view !== 'mine') return first
    for (const cat of [...cats].reverse()) if (!first.has(cat.coat_type)) first.set(cat.coat_type, cat)
    return first
  })

  $effect(() => {
    void version // recargar al guardar o borrar un gato
    void load(view, mode)
  })

  async function load(which: typeof view, m: typeof mode) {
    loading = true
    error = ''
    try {
      if (which === 'friends' && m !== 'remote') {
        cats = []
        return
      }
      const list = which === 'mine' ? await listMine(m, auth.session?.user.id ?? null) : await listFeed()
      cats = list
      thumbs = await imageUrls(list, 'thumb')
    } catch (err) {
      console.error(err)
      error = 'No se pudo cargar la colección.'
    } finally {
      loading = false
    }
  }

  async function checkApproval() {
    checking = true
    await refreshProfile()
    checking = false
  }

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })
</script>

<div class="screen">
  <header>
    <h1>Colección</h1>
    <button class="account" onclick={() => (showAccount = !showAccount)} aria-expanded={showAccount}>
      {auth.profile?.display_name ?? 'Invitado'} ▾
    </button>
  </header>

  {#if showAccount}
    <section class="panel">
      {#if auth.session}
        <p class="muted small">Sesión: {auth.session.user.email}</p>
        <misty-button variant="glass" size="lg" onclick={signOut}>Cerrar sesión</misty-button>
      {:else if isConfigured}
        <misty-button size="lg" onclick={() => setGuest(false)}>Iniciar sesión o crear cuenta</misty-button>
      {/if}
      {#if !theme.forced}
        <misty-surface elevation="1" padding="sm">
          <misty-toggle
            label="Tema oscuro"
            checked={theme.current === 'dark'}
            onchange={(e) => setTheme(e.currentTarget.checked ? 'dark' : 'light')}
          ></misty-toggle>
        </misty-surface>
      {/if}
      <InstallSteps />
    </section>
  {/if}

  {#if !isConfigured}
    <p class="banner">⚙️ Supabase aún no está configurado: la app funciona solo en modo invitado.</p>
  {:else if auth.session && !auth.profile?.approved}
    <div class="banner">
      🔒 Tu cuenta está pendiente de aprobación. Mientras, tus gatos se guardan solo en este dispositivo.
      <misty-button variant="tinted" onclick={checkApproval} disabled={checking}>
        {checking ? 'Comprobando…' : '¿Ya me aprobaron?'}
      </misty-button>
    </div>
  {:else if !auth.session}
    <p class="banner">👻 Modo invitado: tus gatos se guardan solo en este dispositivo.</p>
  {/if}

  <div class="segmented" role="tablist">
    <button role="tab" aria-selected={view === 'mine'} class:active={view === 'mine'} onclick={() => (view = 'mine')}>
      Míos
    </button>
    <button
      role="tab"
      aria-selected={view === 'friends'}
      class:active={view === 'friends'}
      onclick={() => (view = 'friends')}
    >
      Amigos
    </button>
  </div>

  {#if error}
    <p class="error">{error}</p>
  {:else if view === 'friends' && mode !== 'remote'}
    <p class="empty muted">
      🔒 El feed de amigos es solo para cuentas aprobadas. Crea una cuenta y pide al administrador que te apruebe.
    </p>
  {:else if view === 'mine'}
    <h2>Pokédex <span class="muted">{dex.size}/{COAT_TYPES.length}</span></h2>
    <div class="dex">
      {#each COAT_TYPES as type (type)}
        {@const cat = dex.get(type)}
        <button class="slot" class:found={cat} disabled={!cat} onclick={() => cat && onOpen(cat)}>
          {#if cat && thumbs.get(cat.id)}
            <img src={thumbs.get(cat.id)} alt={cat.name} />
          {:else}
            <span class="silhouette" aria-hidden="true">🐈</span>
          {/if}
          <span class="slot-label">{COAT_INFO[type].label}</span>
        </button>
      {/each}
    </div>

    <h2>Mis gatos <span class="muted">{cats.length}</span></h2>
    {#if loading && !cats.length}
      <p class="muted">Cargando…</p>
    {:else if !cats.length}
      <p class="empty muted">Aún no tienes gatos. ¡Sal a cazar alguno con la cámara! 📸</p>
    {:else}
      <div class="grid">
        {#each cats as cat (cat.id)}
          <button class="tile" onclick={() => onOpen(cat)}>
            {#if thumbs.get(cat.id)}<img src={thumbs.get(cat.id)} alt={cat.name} />{/if}
            <span class="tile-name">{cat.name}</span>
          </button>
        {/each}
      </div>
    {/if}
  {:else if loading && !cats.length}
    <p class="muted">Cargando…</p>
  {:else if !cats.length}
    <p class="empty muted">Nadie ha encontrado gatos todavía.</p>
  {:else}
    <ul class="feed">
      {#each cats as cat (cat.id)}
        <li>
          <button onclick={() => onOpen(cat)}>
            {#if thumbs.get(cat.id)}<img src={thumbs.get(cat.id)} alt={cat.name} />{/if}
            <div class="info">
              <strong>{cat.name}</strong>
              <CoatBadge coat={cat.coat_type} />
              <span class="muted small">por {cat.author ?? 'alguien'} · {fmtDate(cat.created_at)}</span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .account {
    background: var(--misty-surface-2);
    -webkit-backdrop-filter: var(--misty-glass-effect-filter);
    backdrop-filter: var(--misty-glass-effect-filter);
    border: 1px solid var(--misty-border-2);
    border-radius: var(--misty-radius-pill);
    min-height: 36px;
    padding: 0 14px;
    font-size: var(--misty-font-size-md);
  }

  .panel {
    display: grid;
    gap: 10px;
    margin-bottom: 12px;
  }

  .banner {
    font-size: var(--misty-font-size-md);
    padding: 12px;
    margin: 0 0 12px;
    border-radius: var(--misty-radius-md);
    background: var(--misty-surface-2);
    -webkit-backdrop-filter: var(--misty-glass-effect-filter);
    backdrop-filter: var(--misty-glass-effect-filter);
    border: 1px solid var(--misty-border-3);
    display: grid;
    gap: 8px;
  }

  .banner misty-button {
    justify-self: start;
  }

  .segmented {
    display: grid;
    grid-template-columns: 1fr 1fr;
    background: var(--misty-surface-2);
    -webkit-backdrop-filter: var(--misty-glass-effect-filter);
    backdrop-filter: var(--misty-glass-effect-filter);
    border-radius: var(--misty-radius-md);
    padding: 4px;
    margin-bottom: 16px;
  }

  .segmented button {
    border: none;
    background: none;
    min-height: 38px;
    border-radius: var(--misty-radius-sm);
    color: var(--misty-text-2);
    font-weight: var(--misty-font-weight-semibold);
  }

  .segmented button.active {
    background: var(--misty-accent-light-2);
    color: var(--misty-accent-text);
  }

  h2 {
    font-size: 17px;
    margin: 8px 0 10px;
  }

  .dex {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin-bottom: 16px;
  }

  .slot {
    position: relative;
    aspect-ratio: 1;
    border-radius: var(--misty-radius-md);
    border: 1px dashed var(--misty-border-4);
    background: var(--misty-surface-2);
    -webkit-backdrop-filter: var(--misty-glass-effect-filter);
    backdrop-filter: var(--misty-glass-effect-filter);
    overflow: hidden;
    padding: 0;
    display: grid;
    place-items: center;
  }

  .slot.found {
    border: 2px solid var(--misty-accent-6);
  }

  .slot:disabled {
    cursor: default;
  }

  .slot img,
  .tile img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .silhouette {
    font-size: 40px;
    filter: grayscale(1);
    opacity: 0.35;
  }

  .slot-label,
  .tile-name {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 14px 6px 5px;
    font-size: var(--misty-font-size-xs);
    font-weight: var(--misty-font-weight-semibold);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Sobre una foto el texto es siempre blanco; en una casilla vacía sigue al tema. */
  .found .slot-label,
  .tile-name {
    color: var(--misty-color-white);
    background: linear-gradient(transparent, color-mix(in srgb, var(--misty-color-black) 80%, transparent));
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }

  .tile {
    position: relative;
    aspect-ratio: 1;
    border: none;
    border-radius: var(--misty-radius-sm);
    overflow: hidden;
    background: var(--misty-surface-2);
    padding: 0;
  }

  .feed {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 10px;
  }

  .feed button {
    width: 100%;
    display: flex;
    gap: 12px;
    align-items: center;
    text-align: left;
    background: var(--misty-surface-2);
    -webkit-backdrop-filter: var(--misty-glass-effect-filter);
    backdrop-filter: var(--misty-glass-effect-filter);
    border: 1px solid var(--misty-border-2);
    border-radius: var(--misty-radius-md);
    padding: 8px;
  }

  .feed img {
    width: 76px;
    height: 76px;
    border-radius: var(--misty-radius-sm);
    object-fit: cover;
    flex: none;
  }

  .info {
    display: grid;
    gap: 4px;
    justify-items: start;
    min-width: 0;
  }

  .info strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
  }

  .empty {
    margin: 0;
    text-align: center;
    padding: 24px 12px;
    border-radius: var(--misty-radius-md);
    background: var(--misty-surface-2);
    -webkit-backdrop-filter: var(--misty-glass-effect-filter);
    backdrop-filter: var(--misty-glass-effect-filter);
  }
</style>
