<script lang="ts">
  import Field from '../components/Field.svelte'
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
    <misty-button size="lg" onclick={() => location.reload()}>Reintentar</misty-button>
  {:else}
    <form onsubmit={submit}>
      <misty-surface>
        <div class="fields">
          <Field label="¿Cómo te verán tus amigos?" required maxlength={40} bind:value={name} placeholder="Tu nombre o apodo" />

          <misty-checkbox checked={consent} onchange={(e) => (consent = e.currentTarget.checked)}>
            <span class="consent">
              Acepto que mis fotos de gatos se usen para entrenar el modelo que reconoce los tipos de pelaje.
              <span class="muted">(Opcional; puedes cambiarlo después.)</span>
            </span>
          </misty-checkbox>
        </div>
      </misty-surface>

      {#if !auth.profile.approved}
        <p class="note">
          🔒 Tu cuenta aún no está aprobada. Mientras tanto puedes usar la app normalmente, pero tus gatos se
          guardan solo en este dispositivo y no verás los del grupo.
        </p>
      {/if}

      <InstallSteps />

      <misty-button type="submit" size="lg" disabled={busy}>{busy ? 'Guardando…' : 'Empezar a cazar gatos'}</misty-button>
    </form>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <misty-button variant="ghost" onclick={signOut}>Salir</misty-button>
  {/if}
</div>

<style>
  form,
  .fields {
    display: grid;
    gap: 14px;
  }

  .consent {
    font-size: var(--misty-font-size-md);
  }

  .note {
    margin: 0;
    padding: 12px;
    font-size: var(--misty-font-size-md);
    border-radius: var(--misty-radius-md);
    background: var(--misty-surface-2);
    -webkit-backdrop-filter: var(--misty-glass-effect-filter);
    backdrop-filter: var(--misty-glass-effect-filter);
    border: 1px solid var(--misty-warning-icon);
  }
</style>
