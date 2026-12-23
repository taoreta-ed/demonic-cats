<script lang="ts">
  import { edges, paintCatBackdrop } from '../lib/catBackdrop'
  import { theme } from '../lib/theme.svelte'

  let canvas: HTMLCanvasElement
  let width = $state(0)
  let height = $state(0)

  $effect(() => {
    if (width && height) paintCatBackdrop(canvas, width, height, theme.current)
  })

  // Las barras del móvil no muestran el lienzo: toman el color de <html> y de theme-color.
  $effect(() => {
    const { top, bottom } = edges(theme.current)
    document.documentElement.style.background = `linear-gradient(${top} 50%, ${bottom} 50%)`
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = top
  })
</script>

<div class="backdrop" bind:clientWidth={width} bind:clientHeight={height} aria-hidden="true">
  <canvas bind:this={canvas}></canvas>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0 0 auto;
    /* Alto con las barras del navegador ocultas, para no repintar cuando van y vienen. */
    height: 100vh;
    height: 100lvh;
    z-index: -1;
    overflow: hidden;
    pointer-events: none;
  }

  canvas {
    position: absolute;
    left: 0;
    bottom: 0;
    image-rendering: pixelated;
  }
</style>
