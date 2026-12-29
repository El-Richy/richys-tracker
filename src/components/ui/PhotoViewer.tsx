import { useLayoutEffect, useRef } from 'react';
import { Icon } from './Icon';

/** Una foto a pantalla completa. Se cierra tocando en cualquier parte. */
export function PhotoViewer({ src, onClose }: { src: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="viewer"
      data-no-swipe
      aria-label="Foto"
      onClick={(e) => { e.stopPropagation(); onClose(); }}
      onClose={(e) => { e.stopPropagation(); onClose(); }}
    >
      <img src={src} alt="" className="max-h-[calc(100dvh-32px)] max-w-full rounded-2xl object-contain" />
      <button type="button" aria-label="Cerrar foto" className="glass absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full">
        <Icon name="cerrar" className="h-5 w-5" />
      </button>
    </dialog>
  );
}
