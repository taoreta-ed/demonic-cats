# 😈🐈 Demonic Cats

Pokédex de gatos como app web instalable (PWA). Abres la app, apuntas la cámara a un gato y la app:

- detecta si hay un gato y con qué probabilidad (MediaPipe, en el propio teléfono),
- sugiere el tipo de pelaje (gris, naranja, blanco, negro, atigrado, tricolor, carey, esmoquin, siamés),
- te deja ponerle nombre y guardarlo en tu colección.

Los **amigos aprobados** comparten un feed con los gatos de todos. Cualquier otra persona puede usar la app en **modo invitado**: sus gatos se guardan solo en su navegador y nunca llegan al servidor.

## Stack

| Pieza | Tecnología |
|---|---|
| Frontend | Svelte 5 + TypeScript + Vite, PWA con `vite-plugin-pwa` |
| Diseño | [Misty](https://github.com/taoreta-ed/misty) (`@misty-ds/web` y `@misty-ds/tokens`), en claro y oscuro. Notas de uso en [`docs/misty-feedback.md`](docs/misty-feedback.md) |
| Detección | `@mediapipe/tasks-vision` (EfficientDet-Lite0, clase COCO «cat») |
| Pelaje | Heurística de color en HSV (`src/lib/coat.ts`); en la v2 se reemplaza por un modelo propio |
| Cuentas, datos y fotos | Supabase (Auth con código por correo, Postgres con RLS y Storage) |
| Hosting | Vercel |

## Desarrollo

```bash
pnpm install
pnpm dev          # http://localhost:5173 (en localhost la cámara funciona sin HTTPS)
pnpm dev:https    # con certificado local y --host, para probar desde el teléfono en tu red
pnpm test         # pruebas (vitest)
pnpm check        # tipos (svelte-check + tsc)
pnpm build
```

Sin `.env.local` la app arranca en modo invitado: sirve para probar la cámara, la detección y la colección local.

## Configurar Supabase (una vez)

1. Crea un proyecto en [supabase.com](https://supabase.com) (plan gratuito).
2. **SQL Editor** → pega y ejecuta [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). Crea las tablas, las políticas RLS, el bucket `cat-photos` y el trigger que crea el perfil.
3. **Project Settings → API Keys** (o el botón **Connect**): copia la URL del proyecto y la clave `publishable` (`sb_publishable_…`; la `anon` antigua también sirve) en un archivo `.env.local`, con `.env.example` como guía. Nunca uses aquí la clave `secret` ni la `service_role`: se saltan todas las políticas.
4. **Authentication → URL Configuration**: en *Site URL* pon la URL de Vercel (o `http://localhost:5173` mientras desarrollas). En *Redirect URLs* añade `http://localhost:5173` y las demás direcciones desde las que abras la app.
5. **Authentication → SMTP Settings**: configura un SMTP propio. El correo integrado de Supabase solo escribe a los miembros de tu organización, permite unos 2 mensajes por hora y, en proyectos gratuitos creados desde el 3 de junio de 2026, no deja cambiar las plantillas. Resend sirve si tienes un dominio propio.
6. **Authentication → Email Templates**: añade el código a **las dos** plantillas, *Magic link or OTP* y *Confirm sign up* (la que recibe quien entra por primera vez):
   ```html
   <h2>Tu código para Demonic Cats</h2>
   <p style="font-size:28px;letter-spacing:6px"><strong>{{ .Token }}</strong></p>
   <p>O entra con este enlace: <a href="{{ .ConfirmationURL }}">abrir Demonic Cats</a></p>
   ```
   > En iPhone, un enlace del correo se abre en Safari y no dentro de la app instalada, que tiene su propia sesión. Por eso la app pide el **código**.

Sin los pasos 5 y 6 ya puedes probar con tu propio correo, el de tu cuenta de Supabase: llegará un enlace en lugar de un código.

## Aprobar a un amigo

Las cuentas nuevas nacen **sin aprobar**: pueden usar la app, pero en modo invitado. Para aprobar a alguien:

- **Table Editor → profiles**: busca su fila y marca `approved` como `true`, o
- **SQL Editor**:
  ```sql
  update public.profiles set approved = true
  where id = (select id from auth.users where email = 'amigo@correo.com');
  ```

Después, en la app, la persona toca **«¿Ya me aprobaron?»** en Colección. Para retirar el acceso, vuelve a poner `approved = false`.

La aprobación la aplica la base de datos, no solo la interfaz. Sin `approved`, las políticas RLS impiden leer o escribir gatos y fotos, y un usuario no puede cambiarse `approved` a sí mismo.

## Publicar en Vercel

1. En [vercel.com](https://vercel.com), **Add New → Project** e importa este repositorio de GitHub.
2. Framework: **Vite** (se detecta solo). Build: `pnpm build` (Vercel usa pnpm al ver `pnpm-lock.yaml`). Output: `dist`.
3. En **Environment Variables** añade `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Cada `git push` a `main` publica una versión nueva.

## Instalar en el teléfono

- **iPhone**: abre la URL en Safari → Compartir → **Añadir a pantalla de inicio**. Ábrela desde el ícono e inicia sesión ahí.
- **Android**: abre la URL en Chrome → menú ⋮ → **Instalar app** (o acepta el aviso).

La app muestra estos pasos al crear la cuenta y en Colección → menú de cuenta.

## Estructura

```
src/
  lib/          detector (MediaPipe), coat (heurística), image (recortes y WebP),
                cats (servidor o local), localCats (IndexedDB), auth, install, supabase,
                theme (claro/oscuro), catBackdrop (fondo de píxeles)
  screens/      Login, Onboarding, Camera, ResultCard, Collection, CatDetail
  components/   CatBackdrop, Field, CoatPicker, CoatBadge, TabBar, InstallSteps
supabase/migrations/0001_init.sql
tests/          pruebas de la heurística y utilidades de imagen
```

## Pendientes

- [ ] **Quitar la excepción de pnpm** (desde el 24 de diciembre de 2026): el proyecto pasó de npm a pnpm, que no instala versiones con menos de 24 horas. `pnpm-workspace.yaml` exceptúa `@misty-ds/web@0.4.0` y `@misty-ds/tokens@0.4.0`, que ya no lo necesitarán. Borra el archivo y comprueba con `pnpm install`.
- [ ] **Quitar los arreglos provisionales de Misty** cuando salga una versión que los resuelva, empezando por `src/lib/misty.ts`. La lista está en [`docs/misty-feedback.md`](docs/misty-feedback.md).

## Próximo paso (v2): entrenar el modelo de pelaje

Cada gato guarda `coat_guess` (lo que sugirió la app) y `coat_type` (lo que eligió el usuario). Las fotos de usuarios con `training_consent = true` forman un dataset etiquetado. El plan es hacer *transfer learning* con MobileNetV3 en Google Colab, exportar el modelo para el navegador y reemplazar `guessCoat`.
