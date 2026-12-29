import { useHabitStore } from '../../store';
import { BADGE_DEFINITIONS } from '../../utils/badges';
import { Icon } from '../ui/Icon';
import { badgeIcon } from './badgeIcon';

/** Todos los logros: los ganados encendidos y los demás apagados. */
export function BadgeGrid() {
  const unlocked = useHabitStore((s) => s.badges);
  const unlockedIds = new Set(unlocked.map((b) => b.id));

  return (
    <section className="card p-4">
      <h2 className="text-lg">Logros</h2>
      <p className="mt-1 text-text-secondary">{unlockedIds.size} de {BADGE_DEFINITIONS.length}</p>
      <ul className="mt-5 grid grid-cols-3 gap-x-2 gap-y-5">
        {BADGE_DEFINITIONS.map((badge) => {
          const isUnlocked = unlockedIds.has(badge.id);
          return (
            <li key={badge.id} title={badge.descripcion} className="grid content-start justify-items-center text-center">
              <span className={`grid h-14 w-14 place-items-center rounded-full ${isUnlocked ? 'bg-accent text-on-accent' : 'bg-white/5 text-text-secondary'}`}>
                <Icon name={badgeIcon(badge.id)} className="h-6 w-6" />
              </span>
              <p className={`mt-2 text-sm font-medium leading-tight ${isUnlocked ? '' : 'text-text-secondary'}`}>{badge.nombre}</p>
              <p className="mt-0.5 text-[13px] leading-tight text-text-secondary">
                {badge.condicion}<span className="sr-only">{isUnlocked ? ', ganado' : ', pendiente'}</span>
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
