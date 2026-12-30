# Problemas conocidos

Lo que sigue abierto y por qué. Nada de esto impide usar la app. Revisado el 29 dic 2026.

## `npm audit`

Lo que va dentro de la app no tiene avisos (`npm audit --omit=dev`). Quedan 3 moderados en `glob` y `minimatch`, que solo usan las herramientas de compilación (Workbox y el comando de Capacitor), y todavía no hay una versión corregida compatible. No corras `npm audit fix --force`.

## PWA vs Android

- Las notificaciones del navegador piden un contexto seguro. En HTTP local no salen; en la app Android sí. En la PWA solo suenan con la app abierta.
- La PWA y la APK no comparten Dexie. Los datos se pasan con el respaldo JSON.

## Otros

- Las fotos del diario se guardan como data URL en IndexedDB y en el archivo de respaldo, que admite hasta 100 MB. Si no caben, se puede exportar sin fotos.
