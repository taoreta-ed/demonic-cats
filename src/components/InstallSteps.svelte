<script lang="ts">
  import { detectPlatform, install, isStandalone, promptInstall } from '../lib/install.svelte'

  const platform = detectPlatform()
  const installed = isStandalone()
</script>

<misty-surface elevation="1" padding="sm">
  <h3>📲 Instálala en tu teléfono</h3>
  {#if installed}
    <p class="muted">Ya la estás usando instalada. ¡Perfecto!</p>
  {:else if platform === 'ios'}
    <ol>
      <li>Abre esta página en <strong>Safari</strong>.</li>
      <li>Toca el botón <strong>Compartir</strong> (el cuadrado con la flecha hacia arriba).</li>
      <li>Elige <strong>Añadir a pantalla de inicio</strong> y confirma.</li>
      <li>Ábrela desde el ícono nuevo e inicia sesión ahí con tu código.</li>
    </ol>
  {:else if platform === 'android'}
    {#if install.canPrompt}
      <misty-button variant="tinted" size="lg" onclick={promptInstall}>Instalar app</misty-button>
    {:else}
      <ol>
        <li>Abre esta página en <strong>Chrome</strong>.</li>
        <li>Toca el menú <strong>⋮</strong> (arriba a la derecha).</li>
        <li>Elige <strong>Instalar app</strong> o <strong>Añadir a pantalla de inicio</strong>.</li>
      </ol>
    {/if}
  {:else}
    <p class="muted">Abre esta página desde tu teléfono para instalarla como app.</p>
    {#if install.canPrompt}
      <misty-button variant="glass" size="lg" onclick={promptInstall}>Instalar en este equipo</misty-button>
    {/if}
  {/if}
</misty-surface>

<style>
  misty-button {
    display: block;
    margin-top: 10px;
  }

  h3 {
    font-size: var(--misty-font-size-lg);
    margin-bottom: 8px;
  }

  ol {
    margin: 0;
    padding-left: 20px;
    display: grid;
    gap: 6px;
    font-size: var(--misty-font-size-md);
  }

  p {
    margin: 0;
    font-size: var(--misty-font-size-md);
  }
</style>
