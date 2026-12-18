<script lang="ts">
  import { COAT_INFO, type CoatType } from '../lib/coat'

  let { coat, size = 'sm' }: { coat: CoatType; size?: 'sm' | 'md' } = $props()
</script>

<span class="badge {size}">
  <span class="swatch" style:background={COAT_INFO[coat].color}></span>
  {COAT_INFO[coat].label}
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px 3px 4px;
    border-radius: 999px;
    background: var(--surface-2);
    font-size: 12px;
    white-space: nowrap;
  }

  .badge.md {
    font-size: 14px;
    padding: 4px 12px 4px 5px;
  }

  .swatch {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.25);
  }

  .md .swatch {
    width: 18px;
    height: 18px;
  }
</style>
