<script lang="ts">
  import InstallSteps from '../components/InstallSteps.svelte'
  import { auth, saveProfile, signOut } from '../lib/auth.svelte'

  let name = $state('')
  let consent = $state(false)
  let busy = $state(false)
  let error = $state('')

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    busy = true
    error = ''
    try {
      await saveProfile(name.trim(), consent)
    } catch (err) {
      error = err instanceof Error ? err.message : 'No se pudo guardar'
    } finally {
      busy = false
    }
  }
</script>

<div class="center-screen">
  <h1>¡Bienvenido! 😈🐈</h1>

  {#if !auth.profile}
    <p class="error">No se pudo cargar tu perfil. Revisa la conexión e inténtalo de nuevo.</p>
    <button class="btn" onclick={() => location.reload()}>Reintentar</button>
  {:else}
    <form onsubmit={submit}>
      <label for="name">¿Cómo te verán tus amigos?</label>
      <input id="name" required maxlength="40" bind:value={name} placeholder="Tu nombre o apodo" />

      <label class="check">
        <input type="checkbox" bind:checked={consent} />
        <span>
          Acepto que mis fotos de gatos se usen para entrenar el modelo que reconoce los tipos de pelaje.
          <span class="muted">(Opcional; puedes cambiarlo después.)</span>
        </span>
      </label>

      {#if !auth.profile.approved}
        <p class="note">
          🔒 Tu cuenta aún no está aprobada. Mientras tanto puedes usar la app normalmente, pero tus gatos se
          guardan solo en este dispositivo y no verás los del grupo.
        </p>
      {/if}

      <InstallSteps />

      <button class="btn btn-primary btn-block" disabled={busy}>{busy ? 'Guardando…' : 'Empezar a cazar gatos'}</button>
    </form>
    {#if error}<p class="error">{error}</p>{/if}
    <button class="btn btn-block link" onclick={signOut}>Salir</button>
  {/if}
</div>

<style>
  form {
    display: grid;
    gap: 14px;
  }

  label {
    font-size: 14px;
    color: var(--muted);
  }

  .check {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    color: var(--text);
  }

  .check input {
    width: 20px;
    height: 20px;
    flex: none;
    margin-top: 2px;
    accent-color: var(--accent);
  }

  .note {
    margin: 0;
    font-size: 14px;
    padding: 12px;
    border-radius: 12px;
    background: rgba(251, 191, 36, 0.1);
    border: 1px solid rgba(251, 191, 36, 0.35);
  }

  .link {
    background: none;
    color: var(--muted);
    font-weight: 400;
  }
</style>
