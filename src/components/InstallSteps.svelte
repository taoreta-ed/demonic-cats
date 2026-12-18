<script lang="ts">
  import { detectPlatform, install, isStandalone, promptInstall } from '../lib/install.svelte'

  const platform = detectPlatform()
  const installed = isStandalone()
</script>

<section class="install">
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
      <button class="btn btn-primary btn-block" onclick={promptInstall}>Instalar app</button>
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
      <button class="btn btn-block" onclick={promptInstall}>Instalar en este equipo</button>
    {/if}
  {/if}
</section>

<style>
  .install {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 16px;
  }

  h3 {
    font-size: 16px;
    margin-bottom: 8px;
  }

  ol {
    margin: 0;
    padding-left: 20px;
    display: grid;
    gap: 6px;
    font-size: 14px;
  }

  p {
    margin: 0;
    font-size: 14px;
  }
</style>
