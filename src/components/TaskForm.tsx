import { useState } from 'react';
import { ConfirmationDialog } from './ConfirmationDialog';
import { SubtaskEditor } from './SubtaskEditor';
import { FormError, MoreOptions, PriorityField, WhenBox } from './ui/FormBits';
import { Sheet } from './ui/Sheet';
import type { Task, Subtarea } from '../types';
import { notificationBlockReason } from '../lib/notifications';
import { formatFire, taskFire } from '../lib/reminderPlan';
import { confirmDiscard, useUnsaved } from '../lib/unsaved';
import { withDraft } from '../utils/subtasks';

interface TaskFormProps {
  task: Task | null;
  onSubmit: (data: TaskFormData) => void;
  onClose: () => void;
  onDelete?: () => void;
}

export interface TaskFormData {
  titulo: string;
  descripcion: string;
  prioridad: 'alta' | 'media' | 'baja';
  deadline: string;
  recordatorioHora: string;
  subtareas: Subtarea[];
}

export function TaskForm({ task, onSubmit, onClose, onDelete }: TaskFormProps) {
  const [titulo, setTitulo] = useState(task?.titulo ?? '');
  const [descripcion, setDescripcion] = useState(task?.descripcion ?? '');
  const [prioridad, setPrioridad] = useState<'alta' | 'media' | 'baja'>(
    task?.prioridad ?? 'media'
  );
  const [deadline, setDeadline] = useState(task?.deadline ?? '');
  const [recordatorioHora, setRecordatorioHora] = useState(task?.recordatorioHora ?? '');
  const [subtareas, setSubtareas] = useState<Subtarea[]>(
    task?.subtareas ?? []
  );
  
  const [newSubtask, setNewSubtask] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useUnsaved([titulo, descripcion, prioridad, deadline, recordatorioHora, subtareas, newSubtask]);

  const isEdit = task !== null;
  const fire = taskFire({ recordatorioHora, deadline }, task ?? undefined);
  const hasExtras = isEdit && (task.prioridad !== 'media' || !!task.descripcion || task.subtareas.length > 0);

  function close() {
    if (confirmDiscard()) onClose();
  }

  function handleSubmit(e?: { preventDefault(): void }) {
    e?.preventDefault();
    if (!titulo.trim()) {
      setError('El título es obligatorio');
      return;
    }
    onSubmit({
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      prioridad,
      deadline: deadline || '',
      recordatorioHora: recordatorioHora || '',
      subtareas: withDraft(subtareas, newSubtask),
    });
    if (recordatorioHora) {
      const blocked = notificationBlockReason();
      if (blocked) alert(blocked);
    }
  }

  return (
    <Sheet title={isEdit ? 'Editar tarea' : 'Nueva tarea'} subtitle="¿Cuándo te aviso?" onClose={close}>
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <label className="field">
          Título
          <input
            type="text"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Comprar víveres"
            autoComplete="off"
            data-autofocus={isEdit ? undefined : ''}
            className="input"
          />
        </label>

        <div className="space-y-3">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2.5">
            <label className="field">
              Fecha
              <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="input" />
            </label>
            <label className="field">
              Hora del aviso
              <input type="time" value={recordatorioHora} onChange={(e) => setRecordatorioHora(e.target.value)} className="input" />
            </label>
          </div>
          {fire ? (
            <WhenBox
              label={fire > new Date() ? 'Sonará una sola vez' : 'Esa hora ya pasó: no sonará'}
              value={formatFire(fire)}
              onClear={() => setRecordatorioHora('')}
            />
          ) : (
            <WhenBox label="Sin aviso" value="Elige una hora si quieres que te recuerde" />
          )}
        </div>

        <MoreOptions open={hasExtras}>
          <label className="field">
            Descripción
            <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={3} className="input" />
          </label>
          <PriorityField value={prioridad} onChange={setPrioridad} />
          <SubtaskEditor subtareas={subtareas} onChange={setSubtareas} draft={newSubtask} onDraftChange={setNewSubtask} />
        </MoreOptions>

        <FormError>{error}</FormError>

        <div className="space-y-2">
          <button
            type="button"
            onClick={handleSubmit}
            className="btn btn-go"
          >
            {isEdit ? 'Guardar' : 'Crear tarea'}
          </button>
          {onDelete && (
            <button type="button" onClick={() => setConfirmingDelete(true)} className="min-h-12 w-full rounded-full font-medium text-danger">
              Eliminar tarea
            </button>
          )}
        </div>
      </form>

      <ConfirmationDialog
        open={confirmingDelete}
        title="¿Eliminar esta tarea?"
        message="No se puede deshacer."
        onConfirm={() => { setConfirmingDelete(false); onDelete?.(); }}
        onCancel={() => setConfirmingDelete(false)}
      />
    </Sheet>
  );
}
