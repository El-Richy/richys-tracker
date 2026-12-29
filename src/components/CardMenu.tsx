import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

export interface CardMenuItem {
  label: string;
  onSelect: () => void;
  tone?: 'danger' | 'accent';
}

const WIDTH = 176;
const ITEM_HEIGHT = 44;
const GAP = 4;
/** Espacio que ocupa la barra de pestañas. */
const BOTTOM_GUARD = 96;

/**
 * Menú ⋯ de una tarjeta. Se dibuja en <body>: dentro de la tarjeta lo recortan
 * `content-visibility` y las transformaciones de las animaciones.
 */
export function CardMenu({ items, label }: { items: CardMenuItem[]; label: string }) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isOpen = position !== null;

  useEffect(() => {
    if (!isOpen) return;
    menuRef.current?.querySelector('button')?.focus({ preventScroll: true });
    const close = () => setPosition(null);
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close();
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [isOpen]);

  function toggle() {
    const button = buttonRef.current;
    if (isOpen || !button) {
      setPosition(null);
      return;
    }
    const rect = button.getBoundingClientRect();
    const height = items.length * ITEM_HEIGHT;
    const fitsBelow = rect.bottom + GAP + height <= window.innerHeight - BOTTOM_GUARD;
    setPosition({
      top: fitsBelow ? rect.bottom + GAP : Math.max(GAP, rect.top - GAP - height),
      left: Math.max(GAP, rect.right - WIDTH),
    });
  }

  return (
    // React propaga los toques del portal hasta la tarjeta: aquí se detienen.
    <div onClick={(e) => e.stopPropagation()}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="w-11 h-11 -m-1.5 flex items-center justify-center text-text-secondary hover:text-text-primary rounded-lg hover:bg-bg-elevated transition-colors"
      >
        ⋯
      </button>
      {createPortal(
        <AnimatePresence>
          {position && (
            <motion.div
              ref={menuRef}
              role="menu"
              className="fixed bg-bg-elevated border border-border rounded-lg shadow-lg z-[60] overflow-hidden"
              style={{ top: position.top, left: position.left, width: WIDTH }}
              initial={{ opacity: 0, scale: 0.9, y: -5 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -5 }}
              transition={{ duration: 0.15 }}
            >
              {items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  onClick={() => { setPosition(null); item.onSelect(); }}
                  style={{ height: ITEM_HEIGHT }}
                  className={`w-full px-4 text-sm hover:bg-bg-card text-left transition-colors ${
                    item.tone === 'danger' ? 'text-danger' : item.tone === 'accent' ? 'text-accent font-bold' : 'text-text-primary'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}
