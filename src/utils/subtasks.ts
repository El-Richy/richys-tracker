import type { Subtarea } from '../types';
import { generateId } from './idUtils';

/** Suma a la lista lo que quedó escrito, para no perderlo al guardar. */
export function withDraft(subtareas: Subtarea[], draft: string): Subtarea[] {
  const nombre = draft.trim();
  return nombre ? [...subtareas, { id: generateId(), nombre, completada: false }] : subtareas;
}
