import type { IconName } from '../ui/Icon';

const EXACT: Record<string, IconName> = {
  streak_30: 'medalla',
  streak_100: 'corona',
  first_check: 'estrella',
  checks_50: 'medalla',
  checks_100: 'trofeo',
  points_300: 'gema',
  points_1000: 'corona',
  journal_first: 'lapiz',
  tasks_50: 'rayo',
  mood_perfect_5: 'sol',
  sync_perfect: 'loto',
};
const BY_KIND: Record<string, IconName> = {
  streak: 'llama', habits: 'lazo', points: 'estrella', journal: 'libro', tasks: 'lista',
};

/** Dibujo de línea de cada logro, según su id. */
export function badgeIcon(id: string): IconName {
  return EXACT[id] ?? BY_KIND[id.split('_')[0]] ?? 'medalla';
}
