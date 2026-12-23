<script lang="ts">
  import type { Tab } from '../lib/types'

  let { tab = $bindable() }: { tab: Tab } = $props()
</script>

<nav>
  <button class:active={tab === 'camera'} onclick={() => (tab = 'camera')} aria-current={tab === 'camera' && 'page'}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
    <span>Cámara</span>
  </button>
  <button class:active={tab === 'collection'} onclick={() => (tab = 'collection')} aria-current={tab === 'collection' && 'page'}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
    <span>Colección</span>
  </button>
</nav>

<style>
  nav {
    position: fixed;
    inset: auto 0 0 0;
    height: calc(var(--tabbar-h) + var(--safe-bottom));
    padding-bottom: var(--safe-bottom);
    display: flex;
    background: var(--misty-surface-popup);
    -webkit-backdrop-filter: var(--misty-glass-effect-filter);
    backdrop-filter: var(--misty-glass-effect-filter);
    border-top: 1px solid var(--misty-border-2);
    z-index: 10;
  }

  button {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    background: none;
    border: none;
    color: var(--misty-text-3);
    font-size: var(--misty-font-size-xs);
  }

  button:focus-visible {
    outline-offset: -4px;
  }

  button.active {
    color: var(--misty-accent-text);
    font-weight: var(--misty-font-weight-semibold);
  }

  svg {
    width: 26px;
    height: 26px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linejoin: round;
  }
</style>
