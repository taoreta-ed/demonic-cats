<script lang="ts">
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

  {#if step === 'email'}
    <form onsubmit={submitEmail}>
      <label for="email">Tu correo</label>
      <input id="email" type="email" autocomplete="email" required bind:value={email} placeholder="tu@correo.com" />
      <button class="btn btn-primary btn-block" disabled={busy}>
        {busy ? 'Enviando…' : 'Enviarme un código'}
      </button>
    </form>
  {:else}
    <form onsubmit={submitCode}>
      <label for="code">Escribe el código que te llegó a <strong>{email}</strong></label>
      <input
        id="code"
        inputmode="numeric"
        autocomplete="one-time-code"
        pattern={'[0-9]{6,10}'}
        maxlength="10"
        required
        bind:value={code}
        placeholder="123456"
      />
      <button class="btn btn-primary btn-block" disabled={busy}>{busy ? 'Comprobando…' : 'Entrar'}</button>
      <button type="button" class="btn btn-block link" onclick={() => ((step = 'email'), (code = ''))}>
        Usar otro correo
      </button>
    </form>
  {/if}

  {#if error}<p class="error">{error}</p>{/if}

  <div class="divider"><span>o</span></div>
  <button class="btn btn-block" onclick={() => setGuest(true)}>Probar sin cuenta</button>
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

  label {
    font-size: 14px;
    color: var(--muted);
  }

  #code {
    font-size: 24px;
    letter-spacing: 6px;
    text-align: center;
  }

  .link {
    background: none;
    color: var(--muted);
    font-weight: 400;
  }

  .divider {
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--muted);
    font-size: 13px;
  }

  .divider::before,
  .divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--border);
  }

  .small {
    font-size: 13px;
    margin: 0;
    text-align: center;
  }
</style>
