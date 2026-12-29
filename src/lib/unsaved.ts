import { useEffect, useRef } from 'react';

let hasUnsaved = false;

/** Marca el formulario abierto como «con cambios» mientras sus valores difieran de los iniciales. */
export function useUnsaved(values: unknown): void {
  const current = JSON.stringify(values);
  const initial = useRef(current);
  const dirty = current !== initial.current;
  useEffect(() => {
    hasUnsaved = dirty;
    return () => { hasUnsaved = false; };
  }, [dirty]);
}

/** true si se puede cerrar: no hay cambios, o la persona acepta perderlos. */
export function confirmDiscard(): boolean {
  if (!hasUnsaved) return true;
  if (!window.confirm('¿Descartar lo que escribiste?')) return false;
  hasUnsaved = false;
  return true;
}
