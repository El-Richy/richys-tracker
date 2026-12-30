import { AnimatePresence } from 'framer-motion';
import { Sheet } from './ui/Sheet';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  message,
  confirmLabel = 'Eliminar',
  danger = true,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <Sheet title={title} onClose={onCancel}>
          <p className="mb-6 text-text-secondary">{message}</p>
          <div className="space-y-2.5">
            <button type="button" onClick={onConfirm} className={`btn ${danger ? 'btn-danger' : 'btn-go'}`}>{confirmLabel}</button>
            <button type="button" onClick={onCancel} className="btn">Cancelar</button>
          </div>
        </Sheet>
      )}
    </AnimatePresence>
  );
}
