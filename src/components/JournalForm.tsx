import { useState, useRef, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { FormError } from './ui/FormBits';
import { Icon } from './ui/Icon';
import { MoodPicker } from './ui/MoodIcon';
import { Sheet } from './ui/Sheet';
import type { JournalEntry } from '../types';
import { saveJpegToGallery } from '../lib/gallery';
import { comprimirImagen } from '../lib/images';
import type { Mood } from '../utils/moods';
import { confirmDiscard, useUnsaved } from '../lib/unsaved';

interface JournalFormProps {
  onSubmit: (data: JournalFormData) => void;
  onClose: () => void;
  initialData?: Partial<JournalEntry>;
  autoOpenCamera?: boolean;
}

export interface JournalFormData {
  titulo?: string;
  texto: string;
  estadoAnimo?: 1 | 2 | 3 | 4 | 5;
  fotos: string[];
  tipo: 'journal' | 'note';
}

export function JournalForm({ 
  onSubmit, 
  onClose, 
  initialData,
  autoOpenCamera = false
}: JournalFormProps) {
  const [titulo, setTitulo] = useState(initialData?.titulo || '');
  const [texto, setTexto] = useState(initialData?.texto || '');
  const [estadoAnimo, setEstadoAnimo] = useState<Mood | undefined>(
    initialData?.estadoAnimo || (initialData?.tipo === 'note' ? undefined : 3)
  );
  const [fotos, setFotos] = useState<string[]>(initialData?.fotos || []);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // De las fotos basta el largo: comparar varios MB en cada tecla sería lento.
  useUnsaved([titulo, texto, estadoAnimo, fotos.map((foto) => foto.length)]);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoOpenCamera && cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  }, [autoOpenCamera]);

  function close() {
    if (confirmDiscard()) onClose();
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>, fromCamera: boolean) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    setError(null);

    const newFotos: string[] = [];
    
    for (const file of Array.from(files)) {
      try {
        const comprimida = await comprimirImagen(file);
        newFotos.push(comprimida);
        // Las que se eligen de la galería ya están ahí.
        if (fromCamera) void saveJpegToGallery(comprimida);
      } catch (err) {
        console.error('Error procesando imagen:', err);
        setError('No se pudo leer una de las fotos. Prueba con otra.');
      }
    }

    setFotos(prev => [...prev, ...newFotos]);
    setIsProcessing(false);
    e.target.value = '';
  }

  function removeFoto(idx: number) {
    setFotos(prev => prev.filter((_, i) => i !== idx));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim()) {
      setError('Escribe algo en tu diario.');
      return;
    }
    onSubmit({
      titulo: titulo.trim() || undefined,
      texto: texto.trim(),
      estadoAnimo,
      fotos,
      tipo: estadoAnimo ? 'journal' : 'note',
    });
  }

  const title = !initialData ? 'Nueva entrada' : initialData.tipo === 'note' ? 'Editar nota' : 'Editar entrada';

  return (
    <Sheet title={title} onClose={close}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <div className="mb-2 flex min-h-11 items-center justify-between gap-2">
            <p className="text-text-secondary">{estadoAnimo ? '¿Cómo te sientes?' : 'Sin ánimo, se guarda como nota'}</p>
            {estadoAnimo && (
              <button type="button" onClick={() => setEstadoAnimo(undefined)} className="-mr-2 min-h-11 rounded-full px-3 font-medium text-accent-soft">
                Quitar
              </button>
            )}
          </div>
          <MoodPicker value={estadoAnimo} onChange={setEstadoAnimo} />
        </div>

        <label className="field">
          Título (opcional)
          <input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Un gran día" className="input" />
        </label>

        <label className="field">
          Tu día
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escribe lo que quieras recordar"
            rows={6}
            data-autofocus={initialData || autoOpenCamera ? undefined : ''}
            className="input"
          />
        </label>

        <div className="grid grid-cols-4 gap-2">
          {fotos.map((foto, idx) => (
            <div key={idx} className="relative aspect-square overflow-hidden rounded-2xl">
              <img src={foto} className="h-full w-full object-cover" alt={`Foto ${idx + 1}`} />
              <button
                type="button"
                onClick={() => removeFoto(idx)}
                aria-label="Quitar foto"
                className="tap-area !absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-black/70"
              >
                <Icon name="cerrar" className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => cameraInputRef.current?.click()}
            className="grid aspect-square content-center justify-items-center gap-1 rounded-2xl bg-white/5 text-sm text-text-secondary disabled:opacity-40"
          >
            <Icon name="camara" className="h-6 w-6" /> Cámara
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => galleryInputRef.current?.click()}
            className="grid aspect-square content-center justify-items-center gap-1 rounded-2xl bg-white/5 text-sm text-text-secondary disabled:opacity-40"
          >
            <Icon name="imagen" className="h-6 w-6" /> Galería
          </button>
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void handleFileChange(e, true)} />
          <input ref={galleryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void handleFileChange(e, false)} />
        </div>

        <FormError>{error}</FormError>

        <button type="submit" disabled={isProcessing} className="btn btn-go">
          {isProcessing ? 'Preparando fotos…' : 'Guardar'}
        </button>
      </form>
    </Sheet>
  );
}
