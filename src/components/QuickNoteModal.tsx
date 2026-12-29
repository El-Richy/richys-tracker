import { useState, type FormEvent } from 'react';
import { FormError } from './ui/FormBits';
import { Sheet } from './ui/Sheet';
import { confirmDiscard, useUnsaved } from '../lib/unsaved';

interface QuickNoteModalProps {
  onSubmit: (data: { titulo?: string; texto: string }) => void;
  onClose: () => void;
}

export function QuickNoteModal({ onSubmit, onClose }: QuickNoteModalProps) {
  const [titulo, setTitulo] = useState('');
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | null>(null);

  useUnsaved([titulo, texto]);

  function close() {
    if (confirmDiscard()) onClose();
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim()) {
      setError('Escribe algo en tu nota.');
      return;
    }
    onSubmit({
      titulo: titulo.trim() || undefined,
      texto: texto.trim(),
    });
  }

  return (
    <Sheet title="Nueva nota" onClose={close}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="field">
          Título (opcional)
          <input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Una idea" className="input" />
        </label>
        <label className="field">
          Nota
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escríbela antes de que se vaya"
            rows={6}
            data-autofocus
            className="input"
          />
        </label>
        <FormError>{error}</FormError>
        <button type="submit" className="btn btn-go">Guardar</button>
      </form>
    </Sheet>
  );
}
