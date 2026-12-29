import { useSyncExternalStore } from 'react';
import { getLocalDateStr } from '../utils/dateUtils';

const CHECK_MS = 30_000;

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, CHECK_MS);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onChange);
  };
}

const today = () => getLocalDateStr();

/** Fecha local "YYYY-MM-DD". Vuelve a dibujar la pantalla cuando cambia el día con la app abierta. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, today);
}
