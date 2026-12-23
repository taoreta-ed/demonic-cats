// Tema claro u oscuro. Sigue al sistema hasta que la persona elige uno (lo recuerda Misty en localStorage).
import { initTheme } from '@misty-ds/tokens/theme'

const controller = initTheme({ onChange: (next) => (theme.current = next) })

export const theme = $state({
  current: controller.theme,
  /** El navegador oscurece la página por su cuenta: el selector no haría nada. */
  forced: controller.forced,
})

export const setTheme = controller.set
