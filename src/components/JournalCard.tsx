import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CardMenu } from './CardMenu';
import type { JournalEntry } from '../types';

interface JournalCardProps {
  entry: JournalEntry;
  index?: number;
  deferOffscreen?: boolean;
  onDelete: () => void;
  onEdit: () => void;
  onOpen: () => void;
  onEmbed?: (mood: 1 | 2 | 3 | 4 | 5) => void;
}

const MOOD_EMOJIS: Record<number, string> = {
  1: '😞',
  2: '😕',
  3: '😐',
  4: '🙂',
  5: '😄',
};

export function JournalCard({ entry, index = 0, deferOffscreen = false, onDelete, onEdit, onOpen, onEmbed }: JournalCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);
  const [showMoodPicker, setShowMoodPicker] = useState(false);

  const moodEmoji = entry.estadoAnimo ? MOOD_EMOJIS[entry.estadoAnimo] : '📝';
  
  // Formatear fecha
  const dateObj = new Date(entry.creadoEn);
  const formattedDate = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dateObj);

  const displayDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

  const hasPhotos = entry.fotos && entry.fotos.length > 0;
  const maxVisiblePhotos = 3;
  const extraPhotosCount = entry.fotos.length - maxVisiblePhotos;

  return (
    <motion.div
      layout
      className={`bg-bg-card rounded-xl border border-border cursor-pointer hover:bg-bg-elevated/30 transition-colors relative${deferOffscreen ? ' journal-card-deferred' : ''}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -2, scale: 1.005 }}
      transition={{ 
        duration: 0.2,
        delay: index * 0.05,
        ease: "easeOut"
      }}
      onClick={onOpen}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{moodEmoji}</span>
            <span className="text-xs text-text-secondary font-medium">
              {displayDate}
            </span>
          </div>
          
          <CardMenu
            label="Opciones de la entrada"
            items={[
              ...(entry.tipo === 'note'
                ? [{ label: '🚀 Pasar al diario', onSelect: () => setShowMoodPicker(true), tone: 'accent' as const }]
                : []),
              { label: '✏️ Editar', onSelect: onEdit },
              { label: '🗑️ Eliminar', onSelect: onDelete, tone: 'danger' },
            ]}
          />
        </div>

        {/* Ánimo al pasar una nota al diario: ocupa su lugar para no quedar recortado en notas cortas */}
        <AnimatePresence>
          {showMoodPicker && (
            <motion.div 
              className="mb-4 rounded-xl bg-bg-primary/60 flex flex-col items-center p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-4">¿Cómo te sentías en este momento?</p>
              <div className="flex gap-2 mb-6">
                {[1, 2, 3, 4, 5].map(m => (
                  <button
                    key={m}
                    onClick={() => {
                      onEmbed?.(m as 1 | 2 | 3 | 4 | 5);
                      setShowMoodPicker(false);
                    }}
                    className="text-3xl p-2 hover:bg-bg-elevated rounded-xl transition-transform active:scale-90"
                  >
                    {MOOD_EMOJIS[m]}
                  </button>
                ))}
              </div>
              <button 
                onClick={() => setShowMoodPicker(false)}
                className="min-h-11 px-4 text-xs font-bold text-text-secondary hover:text-text-primary uppercase tracking-widest"
              >
                Cancelar
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Título y Texto */}
        <div className="relative">
          {entry.titulo && (
            <h4 className="text-base font-bold text-text-primary mb-1">
              {entry.titulo}
            </h4>
          )}
          <p
            className={`text-base text-text-primary leading-relaxed transition-all ${
              !isExpanded ? 'line-clamp-3' : ''
            }`}
          >
            {entry.texto}
          </p>
          {entry.texto.length > 150 && (
            <button
              onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded); }}
              className="text-accent text-xs font-bold mt-1 hover:underline"
            >
              {isExpanded ? 'Ver menos' : 'Ver más'}
            </button>
          )}
        </div>

        {/* Fotos */}
        {hasPhotos && (
          <div className="flex gap-2 mt-4" onClick={(e) => e.stopPropagation()}>
            {entry.fotos.slice(0, maxVisiblePhotos).map((foto, idx) => (
              <div 
                key={idx} 
                className="relative w-20 h-20 rounded-lg overflow-hidden border border-border cursor-pointer active:scale-95 transition-transform"
                onClick={() => setFotoAmpliada(foto)}
              >
                <img 
                  src={foto} 
                  alt={`Journal photo ${idx}`} 
                  className="w-full h-full object-cover" 
                />
                {idx === maxVisiblePhotos - 1 && extraPhotosCount > 0 && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-bold text-sm">
                    +{extraPhotosCount}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overlay Foto Ampliada */}
      {createPortal(<AnimatePresence>
        {fotoAmpliada && (
          <motion.div
            className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              e.stopPropagation();
              setFotoAmpliada(null);
            }}
          >
            <motion.img
              src={fotoAmpliada}
              className="max-w-full max-h-full object-contain rounded-lg"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
            />
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </motion.div>
  );
}
