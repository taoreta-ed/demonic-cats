<script lang="ts">
  import { COAT_INFO, type CoatType } from '../lib/coat'

  let { coat }: { coat: CoatType } = $props()
</script>

<misty-badge>
  <span class="swatch" style:background={COAT_INFO[coat].color}></span>
  {COAT_INFO[coat].label}
</misty-badge>

<style>
  .swatch {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    box-shadow: 0 0 0 1px var(--misty-border-4);
  }
</style>
