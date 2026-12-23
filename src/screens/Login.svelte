<script lang="ts">
  import Field from '../components/Field.svelte'
  import { sendCode, setGuest, verifyCode } from '../lib/auth.svelte'

  let step = $state<'email' | 'code'>('email')
  let email = $state('')
  let code = $state('')
  let busy = $state(false)
  let error = $state('')

  async function submitEmail(e: SubmitEvent) {
    e.preventDefault()
    busy = true
    error = ''
    try {
      await sendCode(email.trim())
      step = 'code'
    } catch (err) {
      error = err instanceof Error ? err.message : 'No se pudo enviar el código'
    } finally {
      busy = false
    }
  }

  async function submitCode(e: SubmitEvent) {
    e.preventDefault()
    busy = true
    error = ''
    try {
      await verifyCode(email.trim(), code.trim())
    } catch {
      error = 'Código incorrecto o caducado. Revisa el correo o pide otro.'
    } finally {
      busy = false
    }
  }
</script>

<div class="center-screen">
  <img src="/favicon.svg" alt="" class="logo" />
  <h1>Demonic Cats</h1>
  <p class="muted">Fotografía gatos y completa tu pokédex felina.</p>

  <misty-surface>
    {#if step === 'email'}
      <form onsubmit={submitEmail}>
        <Field label="Tu correo" type="email" autocomplete="email" required bind:value={email} placeholder="tu@correo.com" />
        <misty-button type="submit" size="lg" disabled={busy}>{busy ? 'Enviando…' : 'Enviarme un código'}</misty-button>
      </form>
    {:else}
      <form onsubmit={submitCode}>
        <p>Te enviamos un código a <strong>{email}</strong>.</p>
        <Field
          class="code"
          label="Código"
          inputmode="numeric"
          autocomplete="one-time-code"
          pattern={'[0-9]{6,10}'}
          maxlength={10}
          required
          bind:value={code}
          placeholder="123456"
        />
        <misty-button type="submit" size="lg" disabled={busy}>{busy ? 'Comprobando…' : 'Entrar'}</misty-button>
        <misty-button variant="ghost" onclick={() => ((step = 'email'), (code = ''))}>Usar otro correo</misty-button>
      </form>
    {/if}

    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </misty-surface>

  <div class="divider"><span>o</span></div>
  <misty-button variant="glass" size="lg" onclick={() => setGuest(true)}>Probar sin cuenta</misty-button>
  <p class="muted small">
    En modo invitado tus gatos se guardan solo en este dispositivo. Para compartirlos con el grupo,
    crea una cuenta y pide que te aprueben.
  </p>
</div>

<style>
  .logo {
    width: 96px;
    height: 96px;
    border-radius: 24px;
    align-self: center;
  }

  h1 {
    text-align: center;
  }

  h1 + p {
    text-align: center;
    margin: 0;
  }

  form {
    display: grid;
    gap: 12px;
  }

  form p,
  .error {
    margin: 0;
    font-size: var(--misty-font-size-md);
  }

  .error {
    margin-top: 12px;
  }

  form :global(.code::part(input)) {
    font-size: 24px;
    letter-spacing: 6px;
    text-align: center;
  }

  .divider {
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--misty-text-2);
    font-size: var(--misty-font-size-sm);
  }

  .divider::before,
  .divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--misty-border-4);
  }

  .small {
    text-align: center;
  }
</style>
