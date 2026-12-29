import { useState, type FormEvent } from 'react';
import { Icon } from './ui/Icon';
import { SubtaskItem } from './SubtaskItem';
import type { Subtarea } from '../types';

interface SubtaskListProps {
  /** De quién son los pasos: distingue las listas para el lector de pantalla. */
  owner: string;
  subtareas: Subtarea[];
  isDone: (subtarea: Subtarea) => boolean;
  onToggle: (id: string) => void;
  onAdd: (nombre: string) => void;
}

/** Pasos de un hábito o tarea, plegados dentro de su tarjeta. */
export function SubtaskList({ owner, subtareas, isDone, onToggle, onAdd }: SubtaskListProps) {
  const [nombre, setNombre] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!nombre.trim()) return;
    onAdd(nombre.trim());
    setNombre('');
  }

  return (
    <details className="more">
      <summary aria-label={`Pasos de ${owner}`} className="text-sm">
        {subtareas.filter(isDone).length} de {subtareas.length} pasos
        <Icon name="bajar" className="h-4 w-4" />
      </summary>
      <div className="pb-2">
        {subtareas.map((subtarea) => (
          <SubtaskItem
            key={subtarea.id}
            nombre={subtarea.nombre}
            isCompleted={isDone(subtarea)}
            onToggle={() => onToggle(subtarea.id)}
          />
        ))}
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          <Icon name="mas" className="mx-0.5 h-[18px] w-[18px] text-text-secondary" />
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Añadir un paso"
            aria-label={`Añadir un paso a ${owner}`}
            enterKeyHint="done"
            className="min-h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-text-secondary"
          />
        </form>
      </div>
    </details>
  );
}
