# Feedback para Misty

Notas de migrar Demonic Cats, una PWA móvil hecha con Svelte 5 y Vite 8, a `@misty-ds/web` y `@misty-ds/tokens` **0.4.0**. Fecha: 23 de diciembre de 2026.

Se probó en el navegador integrado de Claude (Chromium), a 375×812 y 1280×800, en claro y oscuro. **No se probó en un iPhone ni en un Android reales.** Cada punto indica si se reprodujo o si es una sugerencia.

| # | Punto | Tipo | Prioridad |
|---|---|---|---|
| 1 | Los controles no se reactivan tras `disabled = false` | Error | Alta |
| 2 | Enter no envía el formulario desde `misty-input` | Error | Alta |
| 3 | `misty-input` no admite `maxlength`, `pattern` ni `inputmode` | Falta | Alta |
| 4 | `misty-checkbox` se ve redondo | Error visual | Media |
| 5 | `aria-label` no llega al botón interno | Accesibilidad | Media |
| 6 | Medidas de `misty-input` en el móvil | Mejora | Media |
| 7 | No hay botón de peligro | Falta | Media |
| 8 | Cambiar el color de marca | Mejora | Media |
| 9 | `misty-backdrop` no admite escenas propias | Falta | Media |
| 10 | Uso con Svelte | Documentación | Media |
| 11 | `tokens/fonts` incluye siempre las dos familias | Mejora | Baja |
| 12 | `initTheme()` no avisa si sigue al sistema | Sugerencia | Baja |

## Errores

### 1. Los controles no se reactivan tras `disabled = false`

**Reproducido** en `misty-button`, `misty-input`, `misty-toggle` y `misty-checkbox`, sin Svelte:

```js
const el = document.createElement('misty-button');
document.body.append(el);
await el.updateComplete;

el.disabled = true;
await el.updateComplete;
el.disabled = false;
await el.updateComplete;

el.disabled;                                      // false
el.renderRoot.querySelector('button').disabled;   // true: se queda así
```

- **Impacto:** cualquier botón que se desactiva mientras carga queda inutilizable. Aquí bloqueaba «Guardar» después de cada foto.
- **Causa probable** (leyendo el código): al reflejar la propiedad, el atributo `disabled` del propio elemento dispara `formDisabledCallback(true)` y deja `_formDisabled` en `true`. Al volver a `false`, Lit dibuja primero, todavía con `_formDisabled = true`, y quita el atributo después. El cambio de `_formDisabled` llega en mitad de esa actualización y no provoca otra. Encaja con lo observado: `_formDisabled` acaba en `false` y basta un `requestUpdate()` para arreglarlo. Con `removeAttribute('disabled')` no ocurre.
- **Solución usada:** [`src/lib/misty.ts`](../src/lib/misty.ts) redefine `isDisabled` para mirar solo `disabled`. Deja sin efecto `<fieldset disabled>`, que esta app no usa.
- **Propuesta:** en `formDisabledCallback`, pedir la actualización cuando termine la que está en curso, o distinguir el `disabled` propio del que viene de un `<fieldset>`. Añadir una prueba de ida y vuelta para los cuatro controles.

### 2. Enter no envía el formulario desde `misty-input`

**Reproducido:** un `<form>` con un `misty-input` y un `misty-button type="submit"`. Al escribir y pulsar Enter no se dispara `submit`.

- **Impacto:** en un inicio de sesión, Enter (o «Ir» en el teclado del móvil) es la forma habitual de continuar.
- **Causa:** el `<input>` vive en el Shadow DOM, así que no pertenece al formulario y no hay envío implícito.
- **Solución usada:** [`Field.svelte`](../src/components/Field.svelte) escucha Enter y llama a `form.requestSubmit()`, salvo que el botón de enviar esté desactivado o haya una composición de texto en curso.
- **Propuesta:** hacer lo mismo dentro de `misty-input`.

### 4. `misty-checkbox` se ve redondo

**Reproducido:** `--misty-radius-sm` vale 11px y la caja mide 18px, así que el radio supera la mitad del lado y la casilla es un círculo.

- **Impacto:** parece un botón de radio, que comunica «elige una» y no «activa o desactiva».
- **Solución usada:** `misty-checkbox { --misty-radius-sm: 5px }` en [`app.css`](../src/app.css).
- **Propuesta:** un token propio, por ejemplo `--misty-radius-xs`.

### 5. `aria-label` no llega al botón interno

**Reproducido:** con `<misty-button aria-label="Cerrar">x</misty-button>`, el atributo queda en el elemento exterior y el `<button>` interno, que es el que recibe el foco, no lo tiene. No se probó con un lector de pantalla. Por el código, a `aria-expanded` y `aria-pressed` les pasa lo mismo.

- **Impacto:** afecta a los botones de solo ícono y a los que abren paneles.
- **Solución usada:** texto oculto dentro del botón del dado ([`ResultCard.svelte`](../src/screens/ResultCard.svelte)) y botones nativos para cerrar, el menú de cuenta y las pestañas.
- **Propuesta:** pasar los atributos `aria-*` al botón interno y documentar el caso de solo ícono.

## Lo que falta o se puede mejorar

### 3. `misty-input` no admite `maxlength`, `pattern` ni `inputmode`

**Comprobado en el código.** Hacían falta para el código de acceso (teclado numérico y de 6 a 10 cifras) y para el nombre del gato (40 caracteres).

- **Solución usada:** `Field.svelte` los pone en el `<input>` interno tras `updateComplete` y llama a `requestUpdate()` para recalcular la validez. Funciona porque la validez se lee del campo nativo, pero depende de detalles internos.
- **Propuesta:** exponerlos como propiedades, junto con `minlength`, `readonly`, `min`, `max`, `step` y `enterkeyhint`.

### 6. Medidas de `misty-input` en el móvil

El texto mide 14px y el campo, 36px de alto. Safari en iOS amplía la página al enfocar un campo de menos de 16px (comportamiento conocido; no se probó aquí). Además, junto a un `misty-button size="lg"` de 44px, el campo queda más bajo.

- **Solución usada:** `misty-input::part(input) { height: 44px; font-size: 16px }`. El `part` lo hizo muy fácil.
- **Propuesta:** `size="sm | md | lg"`, como en `misty-button`, con 16px en `lg` o en pantallas táctiles.

### 7. No hay botón de peligro

`misty-badge` tiene `variant="danger"`, pero `misty-button` no.

- **Solución usada:** la clase `.danger` de [`app.css`](../src/app.css) redefine cuatro variables sobre `variant="tinted"`. Cambiar solo `--misty-accent-6` no bastaría: `accent-light-*` ya se calculó en el elemento que define el tema.
- **Propuesta:** `tone="danger"`, combinable con las variantes actuales.

### 8. Cambiar el color de marca

Funciona: con `generatePalette('#D62850')` y diez líneas de CSS cambió todo, en claro y oscuro. Tres detalles:

- Hay que sobrescribir `--misty-color-iris-1…10`, así que un rosa acaba llamándose `iris`. Sobrescribir `--misty-accent-*` obliga a repetirlo para cada tema.
- Con un acento rojizo, el foco de un campo se parece a su estado de error y la acción principal, a una peligrosa. Vendría bien una nota en la documentación.
- El paso 5, que se usa al pasar el cursor sobre `primary`, da 3.16:1 con texto blanco. Con el iris original da 3.20:1, así que tampoco llega a AA.

**Propuesta:** una función `accentCss('#D62850')` que devuelva el CSS y avise del contraste, y comprobar los estados *hover* en `pnpm tokens:check`.

### 9. `misty-backdrop` no admite escenas propias

Queríamos una versión de `pixel` con gatos. Ni las escenas, ni las utilidades de dibujo, ni el color de las barras del navegador son públicos.

- **Solución usada:** se reimplementó la técnica en [`catBackdrop.ts`](../src/lib/catBackdrop.ts) y [`CatBackdrop.svelte`](../src/components/CatBackdrop.svelte), incluidos el repintado y el color de `<html>` y `theme-color`.
- **Propuesta:** `MistyBackdrop.register('gatos', { paint, edges })`. El elemento ya resuelve tema, tamaño y barras: solo falta aceptar un pintor externo. También ayudaría exportar el generador con semilla y el tramado.

### 10. Uso con Svelte

El README menciona Svelte, pero hubo que resolver tres cosas:

- **Tipos:** `HTMLElementTagNameMap` no cubre las plantillas de Svelte. Se declararon en [`src/misty.d.ts`](../src/misty.d.ts); Misty podría incluirlos en `@misty-ds/web/svelte`.
- **`bind:value` y `bind:checked`** no funcionan en elementos personalizados: hay que usar la propiedad y el evento.
- **Falsos avisos de accesibilidad:** Svelte da dos por cada `<misty-button onclick>` (30 en esta app). Se filtran en [`svelte.config.js`](../svelte.config.js).

**Propuesta:** una guía corta para Svelte con estos tres puntos.

### 11. `tokens/fonts` incluye siempre las dos familias

La app solo usa Figtree, pero la compilación genera también cinco archivos de JetBrains Mono (84 kB). El navegador no los descarga si no se usan; el problema es el *precache* de una PWA, que los incluiría al añadir `woff2`.

- **Solución usada:** un patrón que solo guarda Figtree latina en [`vite.config.ts`](../vite.config.ts).
- **Propuesta:** exportar `fonts/sans` y `fonts/mono` por separado.

### 12. `initTheme()` no avisa si sigue al sistema

**Sugerencia.** El controlador ofrece `followSystem()`, pero no dice si el tema actual es una elección guardada o el del sistema. Hace falta para un selector «Sistema / Claro / Oscuro»; aquí se dejó un simple interruptor.

## Componentes que hicieron falta

Se resolvieron con HTML nativo y tokens de Misty:

| Componente | Dónde | ¿En el roadmap? |
|---|---|---|
| Selector de opciones en cuadrícula | Tipo de pelaje | No (sí hay un *select*) |
| Pestañas | «Míos / Amigos» | Sí |
| Barra de navegación inferior | Cámara y Colección | No (hay una superior) |
| Hoja inferior o diálogo | Resultado de la foto, confirmar borrado | Diálogo, sí |
| Medidor | Probabilidad de que sea un gato | No |
| Aviso en línea | Modo invitado, cuenta pendiente | No |
| Toast | Errores de la cámara | Sí |
| Indicador de carga, y `loading` en el botón | Obturador, «Guardando…» | No |

## Lo que funcionó muy bien

- **Tokens semánticos:** el modo claro, que la app no tenía, salió casi gratis. `data-theme` en un contenedor resolvió los controles sobre el vídeo.
- **`initTheme()` y `themeScript()`:** pocas líneas y la elección se conserva al recargar.
- **Validación nativa:** los mensajes salen en el idioma del navegador y anclados al campo.
- **`contrastRatio()` público:** permitió ajustar los colores del fondo de gatos con números. Merece más visibilidad en el README.
- **CSS parts** y documentación en español, clara y con el porqué de cada decisión.
- **Peso:** el JavaScript pasó de 35.0 a 50.6 kB con gzip y el CSS, de 3.2 a 8.4 kB. Incluye Lit, Misty y el código nuevo de la app.
