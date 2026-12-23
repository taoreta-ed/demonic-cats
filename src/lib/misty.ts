// Registra los componentes de Misty y corrige un error de la 0.4.0.
import { MistyFormControl } from '@misty-ds/web'

// Tras `disabled = true` y luego `false`, el control interno se queda desactivado: el navegador avisa de que
// el atributo desapareció (formDisabledCallback) en mitad de la actualización de Lit, y ese cambio se pierde.
// La app no usa <fieldset disabled>, así que basta con mirar la propiedad. Detalles en docs/misty-feedback.md.
Object.defineProperty(MistyFormControl.prototype, 'isDisabled', {
  get(this: MistyFormControl) {
    return this.disabled
  },
})
