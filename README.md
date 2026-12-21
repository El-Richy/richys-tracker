# Richy's Tracker

Tracker de hábitos offline. Los datos viven en el dispositivo (IndexedDB / Dexie). No hay backend ni cuenta.

También corre como PWA y como app Android con Capacitor.

PWA: [https://el-richy.github.io/richys-tracker/](https://el-richy.github.io/richys-tracker/)

## Requisitos

- Node.js 22 o superior
- Para Android: Android Studio y un `dist/` recién construido

## Correr

```bash
npm install
npm run dev
```

Build de producción:

```bash
npm run build
npm run preview
```

Android:

```bash
npm run android
```

Eso construye, sincroniza `android/` y abre Android Studio.

## Respaldo

Ajustes exporta un JSON e importa otro. El tope es 25 MB, el mismo para exportar e importar. Las fotos del diario van dentro de ese JSON.

Reiniciar la app borra los datos locales. Hace falta un respaldo ya guardado para recuperarlos.

## Pruebas

```bash
npm test      # node:test, 31 pruebas (rachas, respaldo, notificaciones, gestos)
npm run lint
```

Pasan, `lint` sin errores (1 aviso de `exhaustive-deps`) y `npm run build` compila (21 dic 2026).

## Licencia

MIT. Ver [LICENSE](LICENSE).

## Pendiente

Estado: **terminado (v1 congelada)**, publicado en la PWA de arriba.

- Rama remota `release/v1-publish-fixes`: ya está fusionada a `main`; se puede borrar (lo decide Sebas).
- `npm audit` de las herramientas de build, `USE_EXACT_ALARM` si se publica en Play y las versiones 4 y 5 de Dexie: ver `KNOWN_ISSUES.md`.
- Un aviso de `react-hooks/exhaustive-deps` en el lint (sin errores).

