// Svelte no sabe que <misty-button> lleva dentro un <button> y pide rol y teclado en cada `onclick`.
const FALSE_POSITIVES = ['a11y_click_events_have_key_events', 'a11y_no_static_element_interactions']

/** @type {import("@sveltejs/vite-plugin-svelte").SvelteConfig} */
export default {
  compilerOptions: {
    warningFilter: (warning) =>
      !(FALSE_POSITIVES.includes(warning.code) && warning.message.includes('<misty-button>')),
  },
}
