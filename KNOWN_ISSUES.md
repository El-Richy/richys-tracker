# Problemas conocidos

Lo que sigue abierto y por qué. Nada de esto impide usar la app. Revisado el 29 dic 2026.

## H10 — Versiones 4 y 5 de Dexie

En `src/db/database.ts` las versiones 4 y 5 copian los stores de la 3 sin cambiar el esquema. No las borres: Dexie ya las aplicó en bases existentes.

## H11 — `npm audit`

El 29 dic 2026 marca 31 avisos (2 críticos y 12 altos).

- Casi todos están en herramientas de desarrollo (Vite, PostCSS, `cross-spawn`, `tar`, etc.), que no van dentro de la APK ni de la PWA. Los de Vite afectan al servidor de desarrollo: no lo expongas a la red.
- `lodash` sí llega a la app, a través de Recharts. Las funciones con aviso son `_.template`, `_.unset`, `_.omit` y `_.pullAt`. Recharts solo usa `omit`, con nombres fijos y en dos gráficos que esta app no tiene (Treemap y Funnel).

No corras `npm audit fix --force`.

## H12 — `USE_EXACT_ALARM`

`android/app/src/main/AndroidManifest.xml` declara `USE_EXACT_ALARM` para que los recordatorios lleguen a horario. En GitHub o sideload no hay problema. Play puede pedir justificación de calendario/alarma.

## Cambio de zona horaria en Android

Si cambias de zona horaria, los avisos ya programados conservan la hora de la zona anterior hasta que la app o el teléfono se vuelven a iniciar.

## PWA vs Android

- Las notificaciones del navegador piden un contexto seguro. En HTTP local no salen; en la app Android sí. En la PWA solo suenan con la app abierta.
- La PWA y la APK no comparten Dexie. Los datos se pasan con el respaldo JSON (tope 25 MB). Las fotos del diario van dentro de ese JSON.

## Otros

- Las fotos del diario se guardan como data URL en IndexedDB y en el archivo de respaldo.
