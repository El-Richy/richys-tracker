# Richy's Tracker

App de hábitos y tareas que funciona **sin conexión, sin cuenta y sin servidor**: todos los datos viven en el dispositivo. Se instala como PWA o como app Android (Capacitor).

**Demo:** <https://el-richy.github.io/richys-tracker/> (PWA; en el navegador, «Instalar» o «Añadir a pantalla de inicio»).

<p>
  <img src="docs/screenshots/01-inicio.png" width="170" alt="Hoy: la fogata y los hábitos del día">
  <img src="docs/screenshots/02-habitos.png" width="170" alt="Hábitos con los últimos siete días unidos por una cuerda">
  <img src="docs/screenshots/03-tareas.png" width="170" alt="Tareas con su fecha y su aviso">
  <img src="docs/screenshots/06-metricas.png" width="170" alt="Métricas semanales">
</p>

Más capturas en [`docs/screenshots/`](docs/screenshots): bienvenida, diario y ajustes. Los datos son ficticios.

## El problema

Las apps de hábitos suelen pedir cuenta, guardar tus datos en un servidor ajeno y castigar un día perdido con la racha a cero. Quería una que fuera mía, rápida, que abriera sin internet y que juntara en un solo sitio hábitos, tareas pendientes y un diario corto.

## La solución

- **La fogata:** cada hábito de hoy es una brasa. Al marcarlo, una chispa la enciende y el fuego crece hasta completar el día. Toma el color que cada persona elige.
- **Hábitos** con días activos, subtareas, prioridad y *días de gracia* para que un fallo no rompa la racha de inmediato. La racha tiene tres estados: activa, en riesgo y rota.
- **Puntos y logros:** un punto por completar, bonos por hitos de racha (3, 7, 14, 30 y 100 días) y un catálogo de insignias (rachas, completados, número de hábitos, puntos).
- **Tareas** con prioridad, fecha límite y subtareas.
- **Diario y notas rápidas** con estado de ánimo y fotos.
- **Métricas:** barras por semana y mes, y un mapa de intensidad de los últimos 35 días.
- **Recordatorios** nativos en Android y notificaciones del navegador en la PWA. Los de hábitos suenan en sus días activos, si faltan por hacer; los de tareas, una sola vez en su fecha.
- **Respaldo en JSON** (exportar e importar, con validación antes de tocar los datos) para pasar la información entre la PWA y el teléfono.

## Stack

React 19 + TypeScript + Vite · Tailwind CSS · Zustand (estado) · Dexie / IndexedDB (datos locales) · Recharts y Framer Motion · `vite-plugin-pwa` (instalable y offline) · Capacitor 8 (Android) · GitHub Actions → GitHub Pages. Pruebas con `node:test`.

## Decisiones y lo que aprendí

- **Local primero.** El historial muestra una primera versión con sincronización y la v1 final sin backend: menos piezas, nada que mantener encendido y sin datos en manos de terceros. El precio es que la PWA y la APK **no comparten** datos; por eso existe el respaldo JSON.
- **Migraciones de esquema que no se pueden borrar.** Dexie ya aplicó las versiones 4 y 5 en bases existentes: aunque sean copias de la 3, eliminarlas rompería a quien ya las tiene.
- **Validar antes de destruir.** Importar un respaldo vacía la base; por eso el importador rechaza un archivo incompleto *antes* de borrar nada, y hay pruebas para ese caso.
- **Un motor de rachas aislado y probado.** Es una función pura con límite de 365 días y pruebas, separada de la interfaz; así se pudo corregir sin tocar pantallas.
- **Auditar antes de congelar.** La v1 se cerró tras una auditoría técnica (`KNOWN_ISSUES.md` documenta lo que no se arregló y por qué), y se fijó Capacitor a una versión sin el aviso de seguridad conocido.
- **Animar solo cuando pasa algo.** La fogata es un SVG movido por un resorte: responde al toque y, a los pocos segundos, deja de dibujar cuadros para no gastar batería. Con «reducir movimiento» activo, cambia sin animarse.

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
npm test      # node:test, 49 pruebas (rachas, respaldo, recordatorios, gestos, fogata)
npm run lint
```

Pasan, `lint` sin avisos y `npm run build` compila (29 dic 2026).

## Licencia

MIT. Ver [LICENSE](LICENSE). Las letras DM Sans y Space Grotesk usan la licencia SIL OFL 1.1; parte de los iconos son de [Lucide](https://lucide.dev) (ISC).

## Pendiente

Estado: **terminado (v1 congelada)**, publicado en la PWA de arriba.

- Ramas remotas: solo `main` (la rama fusionada `release/v1-publish-fixes` se borró el 22 dic 2026).
- `npm audit` de las herramientas de build, `USE_EXACT_ALARM` si se publica en Play y las versiones 4 y 5 de Dexie: ver `KNOWN_ISSUES.md`.
- Para el portafolio: la demo pública ya existe (GitHub Pages, responde 200 el 22 dic 2026). La APK está publicada en la release de GitHub del repo (confirmado por Sebas el 22 dic 2026).
- La sección «Decisiones y lo que aprendí» se redactó a partir del historial de commits y de `KNOWN_ISSUES.md`; conviene que Sebas la reescriba con sus propias palabras.

