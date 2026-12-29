import { Icon } from './Icon';

/** Botón flotante para crear, sobre la barra de abajo y dentro de la columna. */
export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="fixed bottom-[calc(98px+env(safe-area-inset-bottom))] right-[max(18px,calc(50%-197px))] z-20 grid h-14 w-14 place-items-center rounded-full bg-accent text-on-accent shadow-[inset_0_1px_0_#ffffff59,0_10px_26px_#0009] transition-[scale] duration-500 ease-spring active:scale-90"
    >
      <Icon name="mas" className="h-6 w-6" />
    </button>
  );
}
