# Problemas conocidos

Lo que sigue abierto y por qué. Nada de esto impide usar la app. Revisado el 29 dic 2026.

## H10 — Versiones 4 y 5 de Dexie

En `src/db/database.ts` las versiones 4 y 5 copian los stores de la 3 sin cambiar el esquema. No las borres: Dexie ya las aplicó en bases existentes.

## H11 — `npm audit`

Lo que va dentro de la app no tiene avisos (`npm audit --omit=dev`). Quedan 3 moderados en `glob` y `minimatch`, que solo usan las herramientas de compilación (Workbox y el comando de Capacitor), y todavía no hay una versión corregida compatible. No corras `npm audit fix --force`.

## H12 — `USE_EXACT_ALARM`

`android/app/src/main/AndroidManifest.xml` declara `USE_EXACT_ALARM` para que los recordatorios lleguen a horario. En GitHub o sideload no hay problema. Play puede pedir justificación de calendario/alarma.

## PWA vs Android

- Las notificaciones del navegador piden un contexto seguro. En HTTP local no salen; en la app Android sí. En la PWA solo suenan con la app abierta.
- La PWA y la APK no comparten Dexie. Los datos se pasan con el respaldo JSON (tope 25 MB). Las fotos del diario van dentro de ese JSON.

## Otros

- Las fotos del diario se guardan como data URL en IndexedDB y en el archivo de respaldo.
