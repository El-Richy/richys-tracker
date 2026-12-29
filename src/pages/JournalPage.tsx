import { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useJournal } from '../hooks/useJournal';
import { useToday } from '../hooks/useToday';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { JournalCard } from '../components/JournalCard';
import { JournalForm, type JournalFormData } from '../components/JournalForm';
import { JournalDetailModal } from '../components/JournalDetailModal';
import { QuickNoteModal } from '../components/QuickNoteModal';
import { AddButton } from '../components/ui/AddButton';
import { EmptyState } from '../components/ui/EmptyState';
import { Segmented } from '../components/ui/Segmented';
import { getLocalDateStr } from '../utils/dateUtils';
import type { JournalEntry } from '../types';
import { useOverlayHistory } from '../lib/overlayHistory';

const PANES = [
  { value: 'journal', label: 'Diario' },
  { value: 'note', label: 'Notas' },
] as const;

interface JournalPageProps {
  filter: 'journal' | 'note';
  onFilterChange: (filter: 'journal' | 'note') => void;
}

export function JournalPage({ filter, onFilterChange }: JournalPageProps) {
  const {
    entries,
    isLoading,
    createEntry,
    editEntry,
    deleteEntry,
    loadEntries,
    incrustarNotaEnJournal,
  } = useJournal();

  const hoyStr = useToday();

  const [showForm, setShowForm] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showQuickNoteForm, setShowQuickNoteForm] = useState(false);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useOverlayHistory(showForm || showQuickNoteForm || selectedEntry !== null, () => {
    setShowForm(false);
    setEditingEntry(null);
    setShowQuickNoteForm(false);
    setSelectedEntry(null);
  });

  function handleFormSubmit(data: JournalFormData) {
    if (editingEntry) {
      editEntry(editingEntry.id, data);
    } else {
      createEntry(data);
    }
    setShowForm(false);
    setEditingEntry(null);
  }

  // Filtrado
  const filteredEntries = entries.filter(entry => {
    if (filter === 'note') return entry.tipo === 'note';
    return entry.tipo === 'journal';
  });

  // Agrupar entradas por día
  const groupedEntries: Record<string, typeof entries> = {};
  
  filteredEntries.forEach(entry => {
    const dateStr = getLocalDateStr(new Date(entry.creadoEn));
    if (!groupedEntries[dateStr]) {
      groupedEntries[dateStr] = [];
    }
    groupedEntries[dateStr].push(entry);
  });

  const sortedDates = Object.keys(groupedEntries).sort((a, b) => b.localeCompare(a));

  function getDayLabel(dateStr: string) {
    const ayerDate = new Date();
    ayerDate.setDate(ayerDate.getDate() - 1);
    const ayerStr = getLocalDateStr(ayerDate);

    if (dateStr === hoyStr) return 'Hoy';
    if (dateStr === ayerStr) return 'Ayer';

    // Formato: "Jueves, 26 de marzo"
    const dateObj = new Date(dateStr + 'T12:00:00'); // Evitar timezone bugs
    return new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(dateObj);
  }

  return (
    <div className="page page-add">
      <header data-enter className="mb-[22px]">
        <h1>Diario</h1>
        <p className="mt-1.5 text-text-secondary">Reflexiones y momentos</p>
      </header>

      <div className="mb-6">
        <Segmented label="Qué ver" options={PANES} value={filter} onChange={onFilterChange} />
      </div>

      {isLoading && entries.length === 0 && (
        <p className="py-12 text-center text-text-secondary">Cargando diario…</p>
      )}

      {!isLoading && filteredEntries.length === 0 && (
        <EmptyState
          key={filter}
          icon={filter === 'journal' ? 'libro' : 'lapiz'}
          title={filter === 'journal' ? 'Tu diario está vacío' : 'No tienes notas'}
          hint={filter === 'journal' ? '¿Cómo estuvo tu día? Toca + para escribirlo.' : 'Toca + para guardar una idea antes de que se vaya.'}
        />
      )}

      <div key={`list-${filter}`} className="space-y-7">
        {sortedDates.map((dateStr, dateIndex) => (
          <section key={dateStr}>
            <h2 data-enter className="mb-3 text-lg first-letter:uppercase">{getDayLabel(dateStr)}</h2>
            <ul className="grid gap-2.5">
              <AnimatePresence initial={false}>
                {groupedEntries[dateStr].map((entry, i) => (
                  <JournalCard
                    key={entry.id}
                    deferOffscreen={dateIndex > 0 || i > 0}
                    entry={entry}
                    onDelete={() => setDeletingId(entry.id)}
                    onEdit={() => {
                      setEditingEntry(entry);
                      setShowForm(true);
                    }}
                    onOpen={() => setSelectedEntry(entry)}
                    onEmbed={(mood) => incrustarNotaEnJournal(entry.id, mood)}
                  />
                ))}
              </AnimatePresence>
            </ul>
          </section>
        ))}
      </div>

      <AddButton
        label={filter === 'note' ? 'Nueva nota' : 'Nueva entrada'}
        onClick={() => {
          if (filter === 'note') setShowQuickNoteForm(true);
          else setShowForm(true);
        }}
      />

      <AnimatePresence>
        {showForm && (
          <JournalForm
            key={editingEntry?.id ?? 'new'}
            initialData={editingEntry || undefined}
            onSubmit={handleFormSubmit}
            onClose={() => {
              setShowForm(false);
              setEditingEntry(null);
            }}
          />
        )}
        {showQuickNoteForm && (
          <QuickNoteModal
            key="note"
            onSubmit={(data) => {
              createEntry({ ...data, fotos: [] });
              setShowQuickNoteForm(false);
            }}
            onClose={() => setShowQuickNoteForm(false)}
          />
        )}
        {selectedEntry && (
          <JournalDetailModal key={`detail-${selectedEntry.id}`} entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
        )}
      </AnimatePresence>

      <ConfirmationDialog
        open={deletingId !== null}
        title="¿Eliminar esta entrada?"
        message="No se puede deshacer."
        onConfirm={() => {
          if (deletingId) void deleteEntry(deletingId);
          setDeletingId(null);
        }}
        onCancel={() => setDeletingId(null)}
      />
    </div>
  );
}
