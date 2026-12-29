import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTasks } from '../hooks/useTasks';
import { useToday } from '../hooks/useToday';
import { TaskCard } from '../components/TaskCard';
import { TaskForm, type TaskFormData } from '../components/TaskForm';
import { AddButton } from '../components/ui/AddButton';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import type { Task } from '../types';
import { useOverlayHistory } from '../lib/overlayHistory';

export function TasksPage() {
  const {
    tasks,
    isLoading,
    createTask,
    editTask,
    deleteTask,
    toggleTask,
    toggleSubtask,
    addSubtask,
    loadTasks,
  } = useTasks();

  useToday(); // «Venció» depende del día.

  /** null: hoja cerrada. 'new': tarea nueva. */
  const [sheet, setSheet] = useState<Task | 'new' | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);
  const close = () => setSheet(null);
  useOverlayHistory(sheet !== null, close);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const editing = sheet === 'new' ? null : sheet;
  const pending = tasks.filter((t) => !t.completada);
  const completed = tasks.filter((t) => t.completada);

  function handleSubmit(data: TaskFormData) {
    if (editing) editTask(editing.id, data);
    else createTask(data);
    close();
  }

  const renderTask = (task: Task) => (
    <TaskCard
      key={task.id}
      task={task}
      onToggleCheck={() => toggleTask(task.id)}
      onToggleSubtask={(sid) => toggleSubtask(task.id, sid)}
      onAddSubtask={(name) => addSubtask(task.id, name)}
      onEdit={() => setSheet(task)}
    />
  );

  return (
    <div className="page page-add">
      <header data-enter className="mb-[22px]">
        <h1>Tareas</h1>
        <p className="mt-1.5 text-text-secondary">
          {pending.length === 0 ? 'Todo al día' : `${pending.length} pendiente${pending.length !== 1 ? 's' : ''}`}
        </p>
      </header>

      {isLoading && tasks.length === 0 && (
        <p className="py-12 text-center text-text-secondary">Cargando tareas…</p>
      )}

      {!isLoading && tasks.length === 0 && (
        <EmptyState icon="lista" title="No tienes tareas" hint="Toca + para crear una y elegir cuándo te aviso." />
      )}

      <ul className="grid gap-2.5">
        <AnimatePresence initial={false}>{pending.map(renderTask)}</AnimatePresence>
      </ul>

      {completed.length > 0 && (
        <section className="mt-5">
          <button
            type="button"
            data-enter
            onClick={() => setShowCompleted(!showCompleted)}
            aria-expanded={showCompleted}
            className="mb-1 flex min-h-12 items-center gap-2 font-medium text-text-secondary"
          >
            Completadas ({completed.length})
            <Icon name="bajar" className={`h-5 w-5 transition-[rotate] duration-300 ${showCompleted ? 'rotate-180' : ''}`} />
          </button>
          <AnimatePresence initial={false}>
            {showCompleted && (
              <motion.ul
                key="completed"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="grid gap-2.5 overflow-hidden"
              >
                <AnimatePresence initial={false}>{completed.map(renderTask)}</AnimatePresence>
              </motion.ul>
            )}
          </AnimatePresence>
        </section>
      )}

      <AddButton label="Nueva tarea" onClick={() => setSheet('new')} />

      <AnimatePresence>
        {sheet && (
          <TaskForm
            key={editing?.id ?? 'new'}
            task={editing}
            onSubmit={handleSubmit}
            onClose={close}
            onDelete={editing ? () => { deleteTask(editing.id); close(); } : undefined}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
