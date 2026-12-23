// Svelte no conoce los atributos de los Web Components de Misty: aquí se le enseñan los que usa la app.
import type { MistyBadge, MistyButton, MistyCheckbox, MistyInput, MistySurface, MistyToggle } from '@misty-ds/web'
import type { HTMLAttributes } from 'svelte/elements'

type Props<El extends HTMLElement, Keys extends keyof El> = Omit<HTMLAttributes<El>, Keys> & Partial<Pick<El, Keys>>
type Control = 'name' | 'disabled' | 'required'

declare module 'svelte/elements' {
  interface SvelteHTMLElements {
    'misty-badge': Props<MistyBadge, 'variant' | 'appearance' | 'dot'>
    'misty-button': Props<MistyButton, Control | 'variant' | 'size' | 'type' | 'href'>
    'misty-checkbox': Props<MistyCheckbox, Control | 'checked' | 'label'>
    'misty-input': Props<
      MistyInput,
      Control | 'label' | 'placeholder' | 'value' | 'helper' | 'error' | 'type' | 'autocomplete'
    >
    'misty-surface': Props<MistySurface, 'elevation' | 'padding' | 'interactive'>
    'misty-toggle': Props<MistyToggle, Control | 'checked' | 'label'>
  }
}
