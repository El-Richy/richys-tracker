import { useState } from 'react';
import { ConfirmationDialog } from './ConfirmationDialog';
import { SubtaskEditor } from './SubtaskEditor';
import { FormError, MoreOptions, PriorityField, WhenBox } from './ui/FormBits';
import { HabitIcon } from './ui/HabitIcon';
import { Icon } from './ui/Icon';
import { Segmented } from './ui/Segmented';
import { Sheet } from './ui/Sheet';
import type { Habit, Subtarea } from '../types';
import { notificationBlockReason } from '../lib/notifications';
import { formatClock, formatShortDay, habitFires } from '../lib/reminderPlan';
import { lastGrapheme } from '../utils/grapheme';
import { confirmDiscard, useUnsaved } from '../lib/unsaved';
import { withDraft } from '../utils/subtasks';

/** Colores predefinidos para elegir */
const PRESET_COLORS = [
  { value: '#F0611A', label: 'Naranja' },
  { value: '#E8C99A', label: 'Beige' },
  { value: '#22C55E', label: 'Verde' },
  { value: '#3B82F6', label: 'Azul' },
  { value: '#A855F7', label: 'Morado' },
  { value: '#EC4899', label: 'Rosa' },
  { value: '#EF4444', label: 'Rojo' },
  { value: '#F59E0B', label: 'Ámbar' },
];

/** Common shortcuts. Any emoji can also be typed or pasted. */
const PRESET_ICONS = [
  '💪', '📚', '🏃', '💧', '🧘', '🎯', '✍️', '💤',
  '🥗', '🎨', '🎵', '💻', '🧹', '🌅', '📱', '⭐',
  '🧠', '❤️', '🍎', '🚿', '🦷', '🛏️', '🚶', '🚴',
];

/** De lunes a domingo; el número es el de Date.getDay(). */
const DAYS = [
  { day: 1, letter: 'L', label: 'Lunes' },
  { day: 2, letter: 'M', label: 'Martes' },
  { day: 3, letter: 'X', label: 'Miércoles' },
  { day: 4, letter: 'J', label: 'Jueves' },
  { day: 5, letter: 'V', label: 'Viernes' },
  { day: 6, letter: 'S', label: 'Sábado' },
  { day: 0, letter: 'D', label: 'Domingo' },
];

const GRACE = [
  { value: '0', label: 'Ninguno' },
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
] as const;

interface HabitFormProps {
  /** Hábito a editar. Si es null, es modo crear. */
  habit: Habit | null;
  /** Si ya está hecho, el próximo aviso no puede ser hoy. */
  doneToday?: boolean;
  onSubmit: (data: HabitFormData) => void;
  onClose: () => void;
  onDelete?: () => void;
}

export interface HabitFormData {
  nombre: string;
  color: string;
  icono: string;
  diasActivos: number[];
  diasGracia: number;
  recordatorioHora: string | null;
  subtareas: Subtarea[];
  prioridad: 'alta' | 'media' | 'baja';
}

export function HabitForm({ habit, doneToday = false, onSubmit, onClose, onDelete }: HabitFormProps) {
  const [nombre, setNombre] = useState(habit?.nombre ?? '');
  const [color, setColor] = useState(habit?.color ?? '#F0611A');
  const [icono, setIcono] = useState(habit?.icono ?? '💪');
  const [diasActivos, setDiasActivos] = useState<number[]>(
    habit?.diasActivos ?? [1, 2, 3, 4, 5]
  );
  const [diasGracia, setDiasGracia] = useState(habit?.diasGracia ?? 0);
  const [recordatorioHora, setRecordatorioHora] = useState(
    habit?.recordatorioHora ?? ''
  );
  const [subtareas, setSubtareas] = useState<Subtarea[]>(
    habit?.subtareas ?? []
  );
  const [prioridad, setPrioridad] = useState<'alta' | 'media' | 'baja'>(
    habit?.prioridad ?? 'media'
  );
  const [newSubtask, setNewSubtask] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showLook, setShowLook] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useUnsaved([nombre, color, icono, diasActivos, diasGracia, recordatorioHora, subtareas, prioridad, newSubtask]);

  const isEdit = habit !== null;
  const fires = habitFires(recordatorioHora, diasActivos, doneToday, 3);
  const hasExtras = isEdit && (habit.prioridad !== 'media' || habit.diasGracia > 0 || habit.subtareas.length > 0);

  function close() {
    if (confirmDiscard()) onClose();
  }

  function handleSubmit(e?: { preventDefault(): void }) {
    e?.preventDefault();
    setError(null);

    if (!nombre.trim()) {
      setError('El nombre es obligatorio');
      return;
    }

    if (recordatorioHora && diasActivos.length === 0) {
      setError('Elige al menos un día activo para el recordatorio');
      return;
    }

    onSubmit({
      nombre: nombre.trim(),
      color,
      icono,
      diasActivos,
      diasGracia,
      recordatorioHora: recordatorioHora || null,
      subtareas: withDraft(subtareas, newSubtask),
      prioridad,
    });

    if (recordatorioHora) {
      const blocked = notificationBlockReason();
      if (blocked) alert(blocked);
    }
  }

  function toggleDay(day: number) {
    setDiasActivos((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  return (
    <Sheet title={isEdit ? 'Editar hábito' : 'Nuevo hábito'} subtitle="¿Qué días y a qué hora te aviso?" onClose={close}>
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="habit-name" className="mb-1.5 block text-sm text-text-secondary">Nombre</label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowLook(!showLook)}
              aria-expanded={showLook}
              aria-label="Cambiar icono y color"
              className="round grid h-[50px] w-[50px] shrink-0 place-items-center"
            >
              <HabitIcon icono={icono} color={color} />
            </button>
            <input
              id="habit-name"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Meditar 10 minutos"
              autoComplete="off"
              data-autofocus={isEdit ? undefined : ''}
              className="input"
            />
          </div>
        </div>

        {showLook && (
          <div className="space-y-4 rounded-[22px] bg-white/5 p-3.5">
            <div className="grid grid-cols-6 gap-1.5">
              {PRESET_ICONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setIcono(icon)}
                  aria-label={`Icono ${icon}`}
                  aria-pressed={icono === icon}
                  className={`round grid aspect-square place-items-center ${icono === icon ? '!bg-accent text-on-accent' : ''}`}
                >
                  <HabitIcon icono={icon} />
                </button>
              ))}
            </div>
            <label className="flex items-center gap-3 text-sm text-text-secondary">
              <input
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={icono}
                onChange={(e) => {
                  const next = lastGrapheme(e.target.value);
                  if (next) setIcono(next);
                }}
                className="input !w-14 shrink-0 !px-0 text-center text-xl"
              />
              O escribe cualquier emoji
            </label>
            <div role="group" aria-label="Color" className="grid grid-cols-8 gap-1.5">
              {PRESET_COLORS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setColor(value)}
                  aria-label={label}
                  aria-pressed={color === value}
                  className="grid aspect-square place-items-center rounded-full text-on-accent transition-[scale] duration-500 ease-spring active:scale-90"
                  style={{ backgroundColor: value }}
                >
                  {color === value && <Icon name="si" className="h-5 w-5 [stroke-width:3]" />}
                </button>
              ))}
            </div>
          </div>
        )}

        <div role="group" aria-label="Días" className="grid grid-cols-7 gap-1.5">
          {DAYS.map(({ day, letter, label }) => {
            const active = diasActivos.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                aria-label={label}
                aria-pressed={active}
                className={`round aspect-square font-semibold ${active ? '!bg-accent text-on-accent' : 'text-text-secondary'}`}
              >
                {letter}
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          <label className="field">
            Hora del aviso
            <input
              id="reminder-time"
              type="time"
              value={recordatorioHora}
              onChange={(e) => setRecordatorioHora(e.target.value)}
              className="input"
            />
          </label>
          {!recordatorioHora ? (
            <WhenBox label="Sin aviso" value="Elige una hora si quieres que te recuerde" />
          ) : fires.length === 0 ? (
            <WhenBox label="Falta algo" value="Elige al menos un día" onClear={() => setRecordatorioHora('')} />
          ) : (
            <WhenBox
              label={`Sonará a las ${formatClock(fires[0])}, solo si no lo has hecho`}
              value={fires.map(formatShortDay).join(' · ')}
              onClear={() => setRecordatorioHora('')}
            />
          )}
        </div>

        <MoreOptions open={hasExtras}>
          <PriorityField value={prioridad} onChange={setPrioridad} />
          <div>
            <p className="mb-1.5 text-sm text-text-secondary">Días que puedes fallar sin perder la racha</p>
            <Segmented
              label="Días de gracia"
              options={GRACE}
              value={String(diasGracia) as (typeof GRACE)[number]['value']}
              onChange={(value) => setDiasGracia(Number(value))}
            />
          </div>
          <SubtaskEditor subtareas={subtareas} onChange={setSubtareas} draft={newSubtask} onDraftChange={setNewSubtask} />
        </MoreOptions>

        <FormError>{error}</FormError>

        <div className="space-y-2">
          <button
            type="button"
            onClick={handleSubmit}
            className="btn btn-go"
          >
            {isEdit ? 'Guardar' : 'Crear hábito'}
          </button>
          {onDelete && (
            <button type="button" onClick={() => setConfirmingDelete(true)} className="min-h-12 w-full rounded-full font-medium text-danger">
              Eliminar hábito
            </button>
          )}
        </div>
      </form>

      <ConfirmationDialog
        open={confirmingDelete}
        title="¿Eliminar este hábito?"
        message="Se borra con todo su historial, su racha y sus pasos. No se puede deshacer."
        onConfirm={() => { setConfirmingDelete(false); onDelete?.(); }}
        onCancel={() => setConfirmingDelete(false)}
      />
    </Sheet>
  );
}
