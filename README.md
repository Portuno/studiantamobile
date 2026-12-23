# Studianta (app)

Todo lo que una chica necesita, en un mismo lugar. Expo SDK 58, Android, iOS y web, con la misma cuenta y la misma base que studianta.com.

- `src/app`: pantallas (y `api/`, el servidor que habla con NaN). `src/lib`: datos y lógica. `src/ui`: piezas y tema. `src/servidor`: IA.
- Todo se guarda primero en el teléfono. Con cuenta se sincroniza; ciclo, sellos, tarjetas, exámenes y charla no salen de él. El álbum (recuerdos y cofres) sube cuando la base tiene las tablas de `supabase/album.sql`; hasta entonces queda en el teléfono. Las fichas necesitan además `supabase/fichas.sql`.
- Lo que se comparte a Studianta: `src/lib/enlaces.ts` lee cada sitio (probar con `node prueba/enlaces.mjs <enlace>`), `src/lib/fichas.ts` arma la ficha y `modules/destinos` pone la app entre los destinos sugeridos de Android.
- La clave de NaN vive solo en el servidor (`NAN_API_KEY` en Expo). Los modelos están en `src/servidor/nan.ts`.

`npm run tipos` · `npm test` · `npm run probar:exportar` y `npm run probar` (la app en localhost:8099 con un Supabase de mentira) · `node prueba/columnas.mjs`

Publicar: `npm run publicar:web` (servidor y web) · `npm run publicar:app` (actualiza los teléfonos) · `npx eas-cli build -p android --profile production` (APK).

Después de publicar, https://studianta.expo.app/api/estado tiene que decir `{"oraculo":"si"}`; la dirección principal puede tardar unos minutos en pasar a la versión nueva. En Expo, `NAN_API_KEY` va como Sensitive: las Secret no llegan al servidor.

Qué falta para la 1.0: `PLAN.md`.
