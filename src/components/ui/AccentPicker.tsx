import { ACCENT_COLORS } from '../../store';
import { Icon } from './Icon';

interface AccentPickerProps {
  value: string | undefined;
  onChange: (color: string) => void;
}

export function AccentPicker({ value, onChange }: AccentPickerProps) {
  return (
    <div role="group" aria-label="Color" className="flex justify-between gap-3">
      {ACCENT_COLORS.map((color) => (
        <button
          key={color.id}
          type="button"
          onClick={() => onChange(color.value)}
          aria-label={color.label}
          aria-pressed={value === color.value}
          className="grid h-12 w-12 place-items-center rounded-full text-on-accent transition-[scale] duration-500 ease-spring active:scale-90"
          style={{ backgroundColor: color.value }}
        >
          {value === color.value && <Icon name="si" className="h-6 w-6 [stroke-width:3]" />}
        </button>
      ))}
    </div>
  );
}
