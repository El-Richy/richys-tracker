interface SegmentedProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Selector de una opción entre pocas, con la píldora de la barra de abajo. */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <div
      role="group"
      aria-label={label}
      className="relative isolate grid rounded-full border border-border bg-white/5 p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}
    >
      <span
        aria-hidden="true"
        className="slider inset-y-1 left-1 -z-10"
        style={{ width: `calc((100% - 8px) / ${options.length})`, translate: `${index * 100}% 0` }}
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 rounded-full font-medium transition-colors ${
            option.value === value ? 'text-text-primary' : 'text-text-secondary'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
