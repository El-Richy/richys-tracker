interface SubtaskItemProps {
  nombre: string;
  isCompleted: boolean;
  onToggle: () => void;
}

export function SubtaskItem({ nombre, isCompleted, onToggle }: SubtaskItemProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      role="checkbox"
      aria-checked={isCompleted}
      aria-label={nombre}
      className="check !flex !h-auto min-h-11 !w-full items-center gap-3 !rounded-2xl text-left"
    >
      <span className="!h-[22px] !w-[22px] shrink-0">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="!h-3.5 !w-3.5"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </span>
      <b className={`min-w-0 flex-1 break-words font-normal transition-colors ${isCompleted ? 'text-text-secondary' : ''}`}>{nombre}</b>
    </button>
  );
}
