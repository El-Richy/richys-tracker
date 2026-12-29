/** Geometría de la fogata, en una caja de 340 × 222. */
const CENTER_X = 170;
const BASE_Y = 190;
const MAX_COALS = 9;

/** Contorno de una llama de ancho `w`, alto `h` e inclinación `t`. */
export function flamePath(w: number, h: number, t: number): string {
  if (h < 3) return '';
  const x = CENTER_X;
  const y = BASE_Y;
  return `M${x} ${y}C${x - w * 1.1} ${y} ${x - w * 1.15} ${y - h * 0.38} ${x - w * 0.55} ${y - h * 0.62}`
    + `C${x - w * 0.3} ${y - h * 0.78} ${x - w * 0.1 + t * 0.6} ${y - h * 0.85} ${x + t} ${y - h}`
    + `C${x + w * 0.1 + t * 0.5} ${y - h * 0.78} ${x + w * 0.45} ${y - h * 0.7} ${x + w * 0.7} ${y - h * 0.48}`
    + `C${x + w * 1.1} ${y - h * 0.22} ${x + w * 0.85} ${y} ${x} ${y}Z`;
}

/** Altura de la llama: nada si no hay hábitos hechos y 160 con el día completo. */
export function flameHeight(lit: number, total: number): number {
  return lit > 0 && total > 0 ? 42 + 118 * Math.min(1, lit / total) : 0;
}

export interface Coal { x: number; y: number; rx: number; ry: number; tilt: number }

/** Una brasa por hábito, hasta nueve, de los lados al centro (el último queda delante). */
export function coalsFor(total: number): Coal[] {
  const n = Math.min(MAX_COALS, Math.max(0, total));
  if (n === 0) return [];
  const spread = n <= 5 ? 15.5 * (n - 1) : 62 + (n - 5) * 5.5;
  const gap = n === 1 ? 31 : (spread * 2) / (n - 1);
  const rx = Math.min(30, Math.max(18, gap * 0.97));
  return Array.from({ length: n }, (_, i) => {
    const side = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const reach = Math.abs(side) * (spread / 62);
    return {
      x: CENTER_X + side * spread,
      y: 208 - 11.5 * reach ** 1.3,
      rx: rx - 4.5 * reach,
      ry: rx * 0.53 - reach,
      tilt: side * 9 * (i % 2 ? -0.6 : 1),
    };
  }).sort((a, b) => Math.abs(b.x - CENTER_X) - Math.abs(a.x - CENTER_X) || a.x - b.x);
}

/** Brasas encendidas: una por hábito hecho y, si hay más hábitos que brasas, en proporción. */
export function litCoals(lit: number, total: number): number {
  if (total <= MAX_COALS) return Math.min(lit, total);
  if (lit >= total) return MAX_COALS;
  return lit === 0 ? 0 : Math.min(MAX_COALS - 1, Math.max(1, Math.round((lit / total) * MAX_COALS)));
}
