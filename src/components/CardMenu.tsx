import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon, type IconName } from './ui/Icon';

export interface CardMenuItem {
  label: string;
  icon: IconName;
  onSelect: () => void;
  tone?: 'danger';
}

const WIDTH = 200;
const ITEM_HEIGHT = 48;
/** Borde y relleno de la caja. */
const FRAME = 14;
const GAP = 4;
/** Espacio que ocupa la barra de pestañas. */
const BOTTOM_GUARD = 104;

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
    const height = items.length * ITEM_HEIGHT + FRAME;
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
        className="round -mr-2.5 -mt-2.5 grid h-11 w-11 place-items-center !bg-transparent text-text-secondary"
      >
        <Icon name="opciones" />
      </button>
      {createPortal(
        <AnimatePresence>
          {position && (
            <motion.div
              ref={menuRef}
              role="menu"
              className="fixed z-[60] origin-top-right rounded-[22px] border border-border bg-bg-elevated p-1.5 shadow-[inset_0_1px_0_#ffffff24,0_14px_34px_#0009]"
              style={{ top: position.top, left: position.left, width: WIDTH }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              {items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  onClick={() => { setPosition(null); item.onSelect(); }}
                  style={{ height: ITEM_HEIGHT }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 text-left transition-colors active:bg-white/10 ${
                    item.tone === 'danger' ? 'text-danger' : ''
                  }`}
                >
                  <Icon name={item.icon} className="h-5 w-5" />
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
