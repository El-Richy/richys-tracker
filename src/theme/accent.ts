export const DEFAULT_ACCENT = '#F0611A';
export const DEFAULT_ACCENT_CHANNELS = '240 97 26';

/** Space-separated RGB channels for `rgb(var(--accent-rgb) / <alpha>)`. */
export function hexToRgbChannels(hex: string | null | undefined): string {
  if (!hex) return DEFAULT_ACCENT_CHANNELS;
  const normalized = hex.trim().replace('#', '');
  const full = normalized.length === 3
    ? normalized.split('').map((channel) => channel + channel).join('')
    : normalized;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return DEFAULT_ACCENT_CHANNELS;
  const value = Number.parseInt(full, 16);
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
}

/** Acerca un color al blanco: 0 lo deja igual, 1 es blanco. */
function lighten(channels: string, amount: number): string {
  return channels
    .split(' ')
    .map((channel) => Math.round(Number(channel) + (255 - Number(channel)) * amount))
    .join(' ');
}

/**
 * Tonos que salen del acento elegido: el claro de los iconos y los de la fogata.
 * El naranja tiene los suyos, afinados a mano; los demás se calculan.
 */
export function accentShades(hex: string | null | undefined): Record<string, string> {
  const accent = hexToRgbChannels(hex);
  if (accent === DEFAULT_ACCENT_CHANNELS) {
    return {
      '--accent-rgb': accent,
      '--accent-soft-rgb': '255 141 67',
      '--flame-mid-rgb': '255 154 61',
      '--flame-core-rgb': '255 224 163',
      '--coal-rgb': '255 122 53',
    };
  }
  return {
    '--accent-rgb': accent,
    '--accent-soft-rgb': lighten(accent, 0.3),
    '--flame-mid-rgb': lighten(accent, 0.38),
    '--flame-core-rgb': lighten(accent, 0.8),
    '--coal-rgb': lighten(accent, 0.18),
  };
}

export function applyAccentColor(hex: string | null | undefined): void {
  if (typeof document === 'undefined') return;
  for (const [name, value] of Object.entries(accentShades(hex))) {
    document.documentElement.style.setProperty(name, value);
  }
}
