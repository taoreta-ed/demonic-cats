import { mount } from 'svelte'
import '@misty-ds/tokens/css'
import '@misty-ds/tokens/fonts'
import './lib/misty'
import './app.css'
// Se importa pronto para capturar el evento `beforeinstallprompt` de Chrome.
import './lib/install.svelte'
import App from './App.svelte'

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
