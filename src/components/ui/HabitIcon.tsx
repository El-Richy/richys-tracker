import { Icon, type IconName } from './Icon';

/** Dibujo de línea de cada atajo. Lo guardado sigue siendo el emoji que se eligió. */
const LINE_ICONS: Record<string, IconName> = {
  '💪': 'pesa', '📚': 'libro', '🏃': 'pasos', '💧': 'gota', '🧘': 'loto', '🎯': 'meta',
  '✍': 'lapiz', '💤': 'luna', '🥗': 'ensalada', '🎨': 'paleta', '🎵': 'musica', '💻': 'portatil',
  '🧹': 'limpiar', '🌅': 'amanecer', '📱': 'telefono', '⭐': 'estrella', '🧠': 'mente', '❤': 'corazon',
  '🍎': 'manzana', '🚿': 'ducha', '🦷': 'cepillo', '🛏': 'cama', '🚶': 'caminar', '🚴': 'bici',
};

interface HabitIconProps {
  icono: string;
  /** Color que la persona eligió para el hábito. */
  color?: string;
}

/** Los atajos se dibujan con línea; cualquier otro emoji se muestra tal cual. */
export function HabitIcon({ icono, color }: HabitIconProps) {
  const name = LINE_ICONS[icono.replace(/️/g, '')];
  return (
    <span aria-hidden="true" className="grid w-6 shrink-0 place-items-center text-xl leading-none" style={{ color }}>
      {name ? <Icon name={name} /> : icono}
    </span>
  );
}
