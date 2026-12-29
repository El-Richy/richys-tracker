import { useState } from 'react';
import type { JournalEntry } from '../types';
import { MOODS } from '../utils/moods';
import { MoodIcon } from './ui/MoodIcon';
import { PhotoViewer } from './ui/PhotoViewer';
import { Sheet } from './ui/Sheet';

interface JournalDetailModalProps {
  entry: JournalEntry;
  onClose: () => void;
}

export function JournalDetailModal({ entry, onClose }: JournalDetailModalProps) {
  const [photo, setPhoto] = useState<string | null>(null);

  const date = new Date(entry.creadoEn).toLocaleDateString('es-CO', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  const mood = MOODS.find((m) => m.value === entry.estadoAnimo);

  return (
    <Sheet
      title={entry.titulo || (entry.tipo === 'note' ? 'Nota' : 'Entrada del diario')}
      subtitle={<span className="block first-letter:uppercase">{date}</span>}
      onClose={onClose}
    >
      <div className="space-y-5">
        {mood && (
          <p className="flex items-center gap-2.5 font-medium text-secondary">
            <MoodIcon mood={mood.value} /> {mood.label}
          </p>
        )}
        <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed">{entry.texto}</p>
        {entry.fotos?.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5">
            {entry.fotos.map((foto, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPhoto(foto)}
                aria-label={`Ampliar foto ${i + 1}`}
                className={`overflow-hidden rounded-[20px] ${entry.fotos.length === 1 ? 'col-span-2' : 'aspect-[3/4]'}`}
              >
                <img src={foto} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
      {photo && <PhotoViewer src={photo} onClose={() => setPhoto(null)} />}
    </Sheet>
  );
}
