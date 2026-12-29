import { motion, AnimatePresence } from 'framer-motion';
import { useUiStore } from '../store';
import { Icon, type IconName } from './ui/Icon';

const LOOK: Record<'success' | 'error' | 'info', { icon: IconName; color: string }> = {
  success: { icon: 'si', color: 'text-accent-soft' },
  error: { icon: 'alerta', color: 'text-danger' },
  info: { icon: 'info', color: 'text-secondary' },
};

/** Mensajes breves de toda la app. Se quitan solos o al tocarlos. */
export function Toast() {
  const toasts = useUiStore((s) => s.toasts);
  const removeToast = useUiStore((s) => s.removeToast);

  return (
    <div
      role="status"
      className="pointer-events-none fixed left-1/2 top-5 z-[100] flex w-[min(360px,calc(100%-36px))] -translate-x-1/2 flex-col gap-2"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.button
            key={toast.id}
            type="button"
            layout
            initial={{ opacity: 0, y: -60 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={() => removeToast(toast.id)}
            className="glass pointer-events-auto flex items-center gap-3 rounded-[24px] px-4 py-3.5 text-left"
          >
            <span className={LOOK[toast.type].color}><Icon name={LOOK[toast.type].icon} /></span>
            <span className="min-w-0 flex-1 break-words font-medium leading-snug">{toast.message}</span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
