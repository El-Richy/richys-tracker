import { motion } from 'framer-motion';
import { Check } from './ui/Check';
import { SubtaskList } from './SubtaskList';
import { TaskNote } from './TaskNote';
import type { Task } from '../types';

interface TaskCardProps {
  task: Task;
  onToggleCheck: () => void;
  onToggleSubtask: (subtaskId: string) => void;
  onAddSubtask: (name: string) => void;
  onEdit: () => void;
}

export function TaskCard({ task, onToggleCheck, onToggleSubtask, onAddSubtask, onEdit }: TaskCardProps) {
  return (
    <motion.li
      layout="position"
      data-enter
      className={`card ${task.completada ? 'card-done' : ''}`}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2 }}
    >
      <div className="row">
        <button type="button" className="row-open" onClick={onEdit}>
          <span className="min-w-0 py-1">
            <span className="row-title">{task.titulo}</span>
            {task.descripcion && <span className="row-note line-clamp-2">{task.descripcion}</span>}
            <TaskNote task={task} />
          </span>
        </button>
        <Check checked={task.completada} label={task.titulo} onToggle={onToggleCheck} />
      </div>
      {task.subtareas.length > 0 && (
        <div className="mx-3.5 border-t border-border">
          <SubtaskList
            owner={task.titulo}
            subtareas={task.subtareas}
            isDone={(subtarea) => !!subtarea.completada}
            onToggle={onToggleSubtask}
            onAdd={onAddSubtask}
          />
        </div>
      )}
    </motion.li>
  );
}
