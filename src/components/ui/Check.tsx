interface CheckProps {
  checked: boolean;
  label: string;
  /** Recibe el botón, para que la chispa sepa de dónde sale. */
  onToggle: (button: HTMLButtonElement) => void;
}

export function Check({ checked, label, onToggle }: CheckProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className="check"
      onClick={(e) => { e.stopPropagation(); onToggle(e.currentTarget); }}
    >
      <span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </span>
    </button>
  );
}
