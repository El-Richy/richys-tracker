import { taskNote } from '../lib/reminderPlan';
import type { Task } from '../types';

/** Segunda línea de una tarea: prioridad alta, cuándo avisa o si venció. */
export function TaskNote({ task }: { task: Task }) {
  const note = taskNote(task);
  return (
    <span className="row-note">
      {task.prioridad === 'alta' && !task.completada && <span className="text-accent-soft">Prioridad alta · </span>}
      <span className={note.late ? 'text-late' : ''}>{note.text}</span>
    </span>
  );
}
