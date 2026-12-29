import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { Segmented } from './Segmented';

type Priority = 'alta' | 'media' | 'baja';

const PRIORITIES = [
  { value: 'baja', label: 'Baja' },
  { value: 'media', label: 'Media' },
  { value: 'alta', label: 'Alta' },
] as const;

export function PriorityField({ value, onChange }: { value: Priority; onChange: (value: Priority) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-sm text-text-secondary">Prioridad</p>
      <Segmented label="Prioridad" options={PRIORITIES} value={value} onChange={onChange} />
    </div>
  );
}

/** Lo que casi nunca se cambia, plegado para que la hoja empiece simple. */
export function MoreOptions({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <details className="more" open={open}>
      <summary>Más opciones <Icon name="bajar" className="h-5 w-5" /></summary>
      <div className="space-y-5 pb-2 pt-1">{children}</div>
    </details>
  );
}

/** Dice con palabras cuándo va a sonar el aviso que se está eligiendo. */
export function WhenBox({ label, value, onClear }: { label: string; value: string; onClear?: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-[20px] bg-accent/10 py-3.5 pl-4 pr-2">
      <div role="status" className="min-w-0 flex-1">
        <p className="text-text-secondary">{label}</p>
        <p className="mt-0.5 font-semibold first-letter:uppercase">{value}</p>
      </div>
      {onClear && (
        <button type="button" onClick={onClear} className="min-h-11 shrink-0 rounded-full px-3 font-medium text-accent-soft">
          Quitar
        </button>
      )}
    </div>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-[18px] bg-danger/10 px-4 py-3 text-danger">{children}</p>;
}
