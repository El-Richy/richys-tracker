import { Icon } from './ui/Icon';
import type { Subtarea } from '../types';
import { withDraft } from '../utils/subtasks';

interface SubtaskEditorProps {
  subtareas: Subtarea[];
  onChange: (subtareas: Subtarea[]) => void;
  draft: string;
  onDraftChange: (draft: string) => void;
}

/** Pasos de un hábito o tarea dentro del formulario. */
export function SubtaskEditor({ subtareas, onChange, draft, onDraftChange }: SubtaskEditorProps) {
  function add() {
    onChange(withDraft(subtareas, draft));
    onDraftChange('');
  }

  return (
    <div>
      <label htmlFor="new-subtask" className="mb-1.5 block text-sm text-text-secondary">Pasos</label>
      {subtareas.map((subtarea) => (
        <div key={subtarea.id} className="flex items-center gap-1 pl-3.5">
          <span className="min-w-0 flex-1 break-words">{subtarea.nombre}</span>
          <button
            type="button"
            onClick={() => onChange(subtareas.filter((s) => s.id !== subtarea.id))}
            aria-label={`Quitar ${subtarea.nombre}`}
            className="grid h-11 w-11 place-items-center rounded-full text-text-secondary"
          >
            <Icon name="cerrar" className="h-4 w-4" />
          </button>
        </div>
      ))}
      <div className="flex gap-2">
        <input
          id="new-subtask"
          type="text"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            add();
          }}
          placeholder="Añadir un paso"
          className="input"
        />
        <button type="button" onClick={add} aria-label="Añadir paso" className="round grid h-[50px] w-[50px] shrink-0 place-items-center text-accent-soft">
          <Icon name="mas" />
        </button>
      </div>
    </div>
  );
}
