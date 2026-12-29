export type Mood = 1 | 2 | 3 | 4 | 5;

export const MOODS: readonly { value: Mood; label: string }[] = [
  { value: 1, label: 'Muy mal' },
  { value: 2, label: 'Mal' },
  { value: 3, label: 'Normal' },
  { value: 4, label: 'Bien' },
  { value: 5, label: 'Muy bien' },
];
