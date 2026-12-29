import { useEffect, useId, useLayoutEffect, useRef, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { usePresence } from 'framer-motion';
import { Icon } from './Icon';

const EXIT_MS = 320;
const DRAG_START_PX = 6;
const DRAG_CLOSE_PX = 90;

interface SheetProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Pide cerrar. Quien la abrió decide: puede negarse si hay cambios sin guardar. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * Hoja que sube desde abajo. Se cierra con ✕, Escape, tocando fuera o arrastrando
 * el encabezado. Dentro de <AnimatePresence> también baja al irse.
 */
export function Sheet({ title, subtitle, onClose, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [isPresent, safeToRemove] = usePresence();
  const drag = useRef({ pointerId: -1, startY: 0, moving: false });
  const pressedOutside = useRef(false);
  const removeRef = useRef(safeToRemove);
  removeRef.current = safeToRemove;

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // Sin un campo marcado, el foco va al título: así no salta el teclado.
    (dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog.querySelector<HTMLElement>('[data-sheet-title]'))?.focus();
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isPresent) {
      delete dialog.dataset.closing; // Se volvió a abrir mientras bajaba.
      return;
    }
    dialog.dataset.closing = '';
    const timer = window.setTimeout(() => {
      dialog.close();
      removeRef.current?.();
    }, EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [isPresent]);

  function isOutside(event: { clientX: number; clientY: number }) {
    const box = ref.current!.getBoundingClientRect();
    return event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right;
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === ref.current && pressedOutside.current && isOutside(event)) onClose();
  }

  function startDrag(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag.current = { pointerId: event.pointerId, startY: event.clientY, moving: false };
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    const state = drag.current;
    const dialog = ref.current;
    if (state.pointerId !== event.pointerId || !dialog) return;
    const distance = event.clientY - state.startY;
    if (!state.moving) {
      if (Math.abs(distance) < DRAG_START_PX) return;
      // Solo al arrastrar: capturar desde el toque se llevaría el clic de la ✕.
      state.moving = true;
      dialog.dataset.dragging = '';
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    dialog.style.setProperty('--drag', `${Math.max(0, distance)}px`);
  }

  function endDrag(event: PointerEvent<HTMLElement>) {
    const state = drag.current;
    const dialog = ref.current;
    if (state.pointerId !== event.pointerId || !dialog) return;
    state.pointerId = -1;
    if (!state.moving) return;
    delete dialog.dataset.dragging;
    if (event.type === 'pointerup' && event.clientY - state.startY > DRAG_CLOSE_PX) onClose();
    dialog.style.removeProperty('--drag');
  }

  return (
    <dialog
      ref={ref}
      className="sheet"
      data-no-swipe
      aria-labelledby={titleId}
      onPointerDown={(e) => { pressedOutside.current = e.target === ref.current && isOutside(e); }}
      onClick={handleClick}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      onClose={(e) => {
        // El navegador puede cerrarla sin preguntar (gesto Atrás): se reabre y decide quien la abrió.
        if (e.target !== ref.current || 'closing' in ref.current.dataset || !ref.current.isConnected) return;
        ref.current.showModal();
        onClose();
      }}
    >
      <header
        className="sheet-head"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="flex items-start gap-3 pt-7">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} tabIndex={-1} data-sheet-title className="break-words text-[26px] outline-none">{title}</h2>
            {subtitle && <p className="mt-1 text-text-secondary">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="round -mr-1 -mt-1.5 grid h-11 w-11 shrink-0 place-items-center text-text-secondary"
          >
            <Icon name="cerrar" className="h-5 w-5" />
          </button>
        </div>
      </header>
      <div className="px-5 pb-[calc(24px+env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}
