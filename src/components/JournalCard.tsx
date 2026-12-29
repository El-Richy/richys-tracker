import { useState } from 'react';
import { motion } from 'framer-motion';
import { CardMenu } from './CardMenu';
import { Icon } from './ui/Icon';
import { MoodIcon, MoodPicker } from './ui/MoodIcon';
import { PhotoViewer } from './ui/PhotoViewer';
import type { JournalEntry } from '../types';
import type { Mood } from '../utils/moods';
import { formatClock } from '../lib/reminderPlan';

interface JournalCardProps {
  entry: JournalEntry;
  deferOffscreen?: boolean;
  onDelete: () => void;
  onEdit: () => void;
  onOpen: () => void;
  onEmbed: (mood: Mood) => void;
}

const MAX_PHOTOS = 3;

export function JournalCard({ entry, deferOffscreen = false, onDelete, onEdit, onOpen, onEmbed }: JournalCardProps) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [showMoodPicker, setShowMoodPicker] = useState(false);
  const photos = entry.fotos ?? [];
  const hiddenPhotos = photos.length - MAX_PHOTOS;

  return (
    <motion.li
      layout="position"
      data-enter
      className={`card relative p-4 ${deferOffscreen ? 'journal-card-deferred' : ''}`}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-start gap-1">
        <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-start gap-3.5 rounded-[18px] text-left">
          <span className="pt-0.5 text-secondary">
            {entry.estadoAnimo ? <MoodIcon mood={entry.estadoAnimo} /> : <Icon name="lapiz" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-text-secondary">{formatClock(new Date(entry.creadoEn))}</span>
            {entry.titulo && <span className="row-title mt-0.5">{entry.titulo}</span>}
            <span className="mt-0.5 line-clamp-4 whitespace-pre-line break-words">{entry.texto}</span>
          </span>
        </button>
        <CardMenu
          label="Opciones de la entrada"
          items={[
            ...(entry.tipo === 'note'
              ? [{ label: 'Pasar al diario', icon: 'libro' as const, onSelect: () => setShowMoodPicker(true) }]
              : []),
            { label: 'Editar', icon: 'editar', onSelect: onEdit },
            { label: 'Eliminar', icon: 'borrar', onSelect: onDelete, tone: 'danger' },
          ]}
        />
      </div>

      {photos.length > 0 && (
        <div className="mt-3.5 grid grid-cols-3 gap-2">
          {photos.slice(0, MAX_PHOTOS).map((foto, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPhoto(foto)}
              aria-label={`Ampliar foto ${i + 1}`}
              className="relative aspect-square overflow-hidden rounded-2xl"
            >
              <img src={foto} alt="" className="h-full w-full object-cover" />
              {i === MAX_PHOTOS - 1 && hiddenPhotos > 0 && (
                <span className="absolute inset-0 grid place-items-center bg-black/50 font-semibold">+{hiddenPhotos}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Al pasar una nota al diario, el ánimo ocupa su lugar: así no se recorta en notas cortas. */}
      {showMoodPicker && (
        <div className="mt-3.5 border-t border-border pt-3.5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-text-secondary">¿Cómo te sentías?</p>
            <button type="button" onClick={() => setShowMoodPicker(false)} className="-mr-2 min-h-11 rounded-full px-3 font-medium text-text-secondary">
              Cancelar
            </button>
          </div>
          <MoodPicker onChange={(mood) => { setShowMoodPicker(false); onEmbed(mood); }} />
        </div>
      )}

      {photo && <PhotoViewer src={photo} onClose={() => setPhoto(null)} />}
    </motion.li>
  );
}
