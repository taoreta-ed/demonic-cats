<script lang="ts">
  import { onMount } from 'svelte'
  import CatBackdrop from './components/CatBackdrop.svelte'
  import TabBar from './components/TabBar.svelte'
  import { auth, initAuth } from './lib/auth.svelte'
  import type { Cat } from './lib/cats'
  import type { Tab } from './lib/types'
  import Camera from './screens/Camera.svelte'
  import CatDetail from './screens/CatDetail.svelte'
  import Collection from './screens/Collection.svelte'
  import Login from './screens/Login.svelte'
  import Onboarding from './screens/Onboarding.svelte'

  let tab = $state<Tab>('camera')
  let selected = $state<Cat | null>(null)
  /** Se incrementa cuando cambia algún gato, para que la colección se recargue. */
  let version = $state(0)

  onMount(() => {
    void initAuth()
  })

  function closeDetail(changed: boolean) {
    selected = null
    if (changed) version++
  }
</script>

<CatBackdrop />

{#if !auth.ready}
  <div class="center-screen splash"><img src="/favicon.svg" alt="Demonic Cats" /></div>
{:else if !auth.session && !auth.guest}
  <Login />
{:else if auth.session && !auth.profile?.display_name}
  <Onboarding />
{:else}
  <!-- El detalle tapa la colección, que sigue montada para conservar su posición. -->
  <main class:covered={selected} inert={!!selected}>
    {#if tab === 'camera'}
      <Camera onSaved={() => version++} />
    {:else}
      <Collection {version} onOpen={(cat) => (selected = cat)} />
    {/if}
  </main>
  {#if selected}
    <CatDetail cat={selected} onClose={closeDetail} />
  {:else}
    <TabBar bind:tab />
  {/if}
{/if}

<style>
  main {
    height: 100%;
  }

  .covered {
    visibility: hidden;
  }

  .splash img {
    width: 112px;
    border-radius: 28px;
    align-self: center;
    animation: pulse 1.2s ease-in-out infinite;
  }

  @keyframes pulse {
    50% {
      opacity: 0.5;
    }
  }
</style>
