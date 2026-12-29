import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useHabits } from '../../hooks/useHabits';
import type { Badge } from '../../types';
import { Icon } from '../ui/Icon';
import { badgeIcon } from './badgeIcon';

/**
 * Toast animado que aparece cuando se desbloquea un badge nuevo.
 * Utiliza el campo 'visto' para asegurar que solo se muestre una vez.
 */
export function BadgeToast() {
  const { badges, confirmBadgeSeen } = useHabits();
  const [toastBadge, setToastBadge] = useState<Badge | null>(null);

  const handleDismiss = useCallback((id: string) => {
    setToastBadge(null);
    confirmBadgeSeen(id);
  }, [confirmBadgeSeen]);

  useEffect(() => {
    if (toastBadge) return;
    const pending = badges.find((badge) => badge.visto === false);
    if (pending) setToastBadge(pending);
  }, [badges, toastBadge]);

  useEffect(() => {
    if (!toastBadge) return;
    const id = toastBadge.id;
    const timer = window.setTimeout(() => handleDismiss(id), 6000);
    return () => window.clearTimeout(timer);
  }, [toastBadge, handleDismiss]);

  return (
    <AnimatePresence>
      {toastBadge && (
        <motion.div
          role="status"
          className="glass fixed left-1/2 top-5 z-50 flex w-[min(360px,calc(100%-36px))] items-center gap-3.5 rounded-[26px] p-3"
          style={{ x: '-50%' }}
          initial={{ y: -110, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -110, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
            <Icon name={badgeIcon(toastBadge.id)} className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-tight">{toastBadge.nombre}</p>
            <p className="mt-0.5 text-sm leading-tight text-text-secondary">{toastBadge.descripcion}</p>
          </div>
          <button
            type="button"
            onClick={() => handleDismiss(toastBadge.id)}
            aria-label="Cerrar logro"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-text-secondary"
          >
            <Icon name="cerrar" className="h-5 w-5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
