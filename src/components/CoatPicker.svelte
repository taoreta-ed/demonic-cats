<script lang="ts">
  import { COAT_INFO, COAT_TYPES, type CoatType } from '../lib/coat'

  let { value = $bindable(), suggested = null }: { value: CoatType; suggested?: CoatType | null } = $props()
</script>

<div class="picker" role="group" aria-labelledby="coat-label">
  <span class="label" id="coat-label">
    Tipo {#if suggested}<span class="muted">(sugerido: {COAT_INFO[suggested].label})</span>{/if}
  </span>
  <div class="coats">
    {#each COAT_TYPES as type (type)}
      <button type="button" aria-pressed={value === type} onclick={() => (value = type)}>
        <span class="swatch" style:background={COAT_INFO[type].color}></span>
        {COAT_INFO[type].label}
      </button>
    {/each}
  </div>
</div>

<style>
  .picker {
    display: grid;
    gap: 6px;
  }

  /* Igual que la etiqueta de misty-input */
  .label {
    padding-left: 2px;
    font-size: var(--misty-font-size-sm);
    font-weight: var(--misty-font-weight-medium);
    color: var(--misty-text-2);
  }

  .muted {
    font-weight: var(--misty-font-weight-regular);
  }

  .coats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }

  button {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 8px;
    border-radius: var(--misty-radius-sm);
    border: 1px solid var(--misty-border-2);
    background: var(--misty-fill-1);
    font-size: var(--misty-font-size-sm);
    transition: background-color var(--misty-motion-duration-fast) var(--misty-motion-easing-standard);
  }

  button:hover {
    background: var(--misty-fill-3);
  }

  button[aria-pressed='true'] {
    border-color: var(--misty-accent-icon);
    background: var(--misty-accent-light-2);
    color: var(--misty-accent-text);
    font-weight: var(--misty-font-weight-semibold);
  }

  .swatch {
    width: 16px;
    height: 16px;
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--misty-border-4);
  }
</style>
