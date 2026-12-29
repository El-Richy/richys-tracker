import { Icon } from './ui/Icon';
import type { Streak } from '../types';

/** Llama y número de días seguidos. Más tenue si hoy todavía falta. */
export function StreakIndicator({ streak }: { streak: Streak | null }) {
  if (!streak || streak.rachaActual === 0) return null;
  const pending = streak.estado === 'en_riesgo';
  const days = `${streak.rachaActual} ${streak.rachaActual === 1 ? 'día seguido' : 'días seguidos'}`;
  return (
    <span className={`ml-1.5 inline-flex items-center gap-0.5 whitespace-nowrap align-[-2px] text-sm font-medium text-secondary ${pending ? 'opacity-70' : ''}`}>
      <Icon name="llama" className="h-4 w-4" />
      <span aria-hidden="true">{streak.rachaActual}</span>
      <span className="sr-only">{days}{pending ? ', falta hoy' : ''}</span>
    </span>
  );
}
