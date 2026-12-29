import { MOODS, type Mood } from '../../utils/moods';

const MOUTHS: Record<Mood, string> = {
  1: 'M8 17.4q4-6 8 0M7.4 7.6l2.4-1M16.6 7.6l-2.4-1',
  2: 'M9 16q3-1.6 6 0',
  3: 'M8.5 15.5h7',
  4: 'M8.5 14.8q3.5 2.4 7 0',
  5: 'M7.8 13.8h8.4a4.2 4.2 0 0 1-8.4 0z',
};

export function MoodIcon({ mood, className = 'w-7 h-7' }: { mood: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <circle cx="12" cy="12" r="9.2" />
      <path d="M8.9 9.3v.6M15.1 9.3v.6" strokeWidth={2.2} />
      <path d={MOUTHS[mood]} />
    </svg>
  );
}

interface MoodPickerProps {
  value?: Mood;
  onChange: (mood: Mood) => void;
}

export function MoodPicker({ value, onChange }: MoodPickerProps) {
  return (
    <div role="group" aria-label="Ánimo" className="flex justify-between gap-1">
      {MOODS.map((mood) => (
        <button
          key={mood.value}
          type="button"
          aria-label={mood.label}
          aria-pressed={mood.value === value}
          onClick={() => onChange(mood.value)}
          className={`round grid h-14 w-14 place-items-center ${
            mood.value === value ? '!bg-accent text-on-accent' : 'text-text-secondary'
          }`}
        >
          <MoodIcon mood={mood.value} className="h-8 w-8" />
        </button>
      ))}
    </div>
  );
}
