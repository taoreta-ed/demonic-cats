<script lang="ts">
  // Campo de Misty con `bind:value` y lo que <misty-input> todavía no ofrece: límites de texto,
  // teclado numérico y enviar el formulario con Enter.
  import type { MistyInput } from '@misty-ds/web'

  interface Props {
    label: string
    value: string
    type?: string
    placeholder?: string
    required?: boolean
    autocomplete?: string
    maxlength?: number
    pattern?: string
    inputmode?: 'numeric'
    class?: string
  }

  let { value = $bindable(), maxlength, pattern, inputmode, ...rest }: Props = $props()

  /** Pasa al <input> interno los atributos que el componente no expone. */
  function nativeAttributes(el: MistyInput) {
    void el.updateComplete.then(() => {
      const input = el.renderRoot.querySelector('input')!
      if (maxlength) input.maxLength = maxlength
      if (pattern) input.pattern = pattern
      if (inputmode) input.inputMode = inputmode
      el.requestUpdate() // vuelve a leer la validez con los límites nuevos
    })
  }

  function submitOnEnter(e: KeyboardEvent & { currentTarget: MistyInput }) {
    if (e.key !== 'Enter' || e.isComposing) return
    const form = e.currentTarget.form
    // Como en un formulario nativo: Enter no hace nada si el botón de enviar está desactivado.
    if (form?.querySelector('misty-button[type="submit"][disabled]')) return
    form?.requestSubmit()
  }
</script>

<misty-input
  {...rest}
  {value}
  use:nativeAttributes
  oninput={(e) => (value = e.currentTarget.value)}
  onkeydown={submitOnEnter}
></misty-input>
