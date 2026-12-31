import { useState, useRef, lazy, Suspense } from 'react';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { AccentPicker } from '../components/ui/AccentPicker';
import { Icon, type IconName } from '../components/ui/Icon';
import { useAuthStore, useHabitStore } from '../store';
import { db } from '../db';
import { withReminderDate } from '../lib/reminderPlan';
import { calcularTotalPuntos } from '../utils/pointsEngine';
import {
  collectBackup,
  readBackupFile,
  shareOrDownloadBackup,
  type BackupPayload,
} from '../lib/backup';
import { keepPhotos, withoutPhotos } from '../lib/backupChunks';
import { MAX_BACKUP_MB } from '../lib/backupValidate';
import { syncReminders } from '../lib/notifications';

const MetricsPage = lazy(() =>
  import('./MetricsPage').then((mod) => ({ default: mod.MetricsPage }))
);

type Confirmation = 'streaks' | 'points' | 'app' | 'logout';

const CONFIRMATIONS: Record<Confirmation, { title: string; message: string; action: string }> = {
  streaks: {
    title: '¿Reiniciar las rachas?',
    message: 'Se borran las rachas actuales y los récords. No se puede deshacer.',
    action: 'Reiniciar rachas',
  },
  points: {
    title: '¿Reiniciar los puntos?',
    message: 'Se borran los puntos acumulados y su historial. No se puede deshacer.',
    action: 'Reiniciar puntos',
  },
  app: {
    title: '¿Borrar todo?',
    message: 'Se eliminan todos tus datos: hábitos, tareas, diario, puntos, rachas y logros. Solo se recuperan con un respaldo ya guardado.',
    action: 'Borrar todo',
  },
  logout: {
    title: '¿Cerrar sesión?',
    message: 'Tus datos quedan guardados en este dispositivo y vuelven a aparecer cuando entres de nuevo. Mientras tanto no sonará ningún recordatorio.',
    action: 'Cerrar sesión',
  },
};

interface SettingsRowProps {
  icon: IconName;
  label: string;
  hint?: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  chevron?: boolean;
}

function SettingsRow({ icon, label, hint, onClick, disabled, danger, chevron }: SettingsRowProps) {
  return (
    <li className="border-b border-border last:border-0">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`flex min-h-[60px] w-full items-center gap-3.5 px-4 py-2 text-left disabled:opacity-40 ${danger ? 'text-danger' : ''}`}
      >
        <span className={danger ? '' : 'text-accent-soft'}><Icon name={icon} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{label}</span>
          {hint && <span className="block text-sm text-text-secondary">{hint}</span>}
        </span>
        {chevron && <Icon name="abrir" className="h-5 w-5 text-text-secondary" />}
      </button>
    </li>
  );
}

interface SettingsPageProps {
  activeSubPage: 'metrics' | null;
  onNavigateSubPage: (sub: 'metrics' | null) => void;
}

export function SettingsPage({ activeSubPage, onNavigateSubPage }: SettingsPageProps) {
  const { user, logout, updateProfile } = useAuthStore();
  const { totalPoints, setTotalPoints } = useHabitStore();

  const [isExporting, setIsExporting] = useState(false);
  const [offerTextOnly, setOfferTextOnly] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [confirmReset, setConfirmReset] = useState<Confirmation | null>(null);

  const [newName, setNewName] = useState(user?.displayName || '');
  const [isSavingName, setIsSavingName] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);

  if (activeSubPage === 'metrics') {
    return (
      <Suspense fallback={<div className="min-h-screen" />}>
        <MetricsPage onBack={() => onNavigateSubPage(null)} />
      </Suspense>
    );
  }

  async function handleExport(textOnly = false) {
    if (!user || isExporting) return;
    try {
      setIsExporting(true);
      const payload = await collectBackup(user);
      await shareOrDownloadBackup(textOnly ? withoutPhotos(payload) : payload);
    } catch (error) {
      console.error('Export error:', error);
      if (!textOnly && error instanceof Error && error.message === 'too_large') {
        setOfferTextOnly(true);
        return;
      }
      alert('No se pudo exportar. En el celular debería abrirse la hoja para guardar o compartir el archivo.');
    } finally {
      setIsExporting(false);
    }
  }

  async function applyBackup(data: BackupPayload) {
    if (!user) return;
    await db.transaction('rw', db.tables, async () => {
      const journal = data.sinFotos
        ? keepPhotos(data.journal, await db.journalEntries.toArray())
        : data.journal;

      await db.habits.clear();
      await db.habitLogs.clear();
      await db.journalEntries.clear();
      await db.tasks.clear();
      await db.streaks.clear();
      await db.badges.clear();
      await db.pointEntries.clear();

      const userId = user.id;
      const reasignar = <T extends { userId?: string }>(item: T): T => ({ ...item, userId });

      if (data.habitos?.length) await db.habits.bulkAdd(data.habitos.map(reasignar));
      if (data.logs?.length) await db.habitLogs.bulkAdd(data.logs);
      if (journal?.length) await db.journalEntries.bulkAdd(journal.map(reasignar));
      if (data.tasks?.length) await db.tasks.bulkAdd(data.tasks.map((task) => withReminderDate(reasignar(task), task)));
      if (data.streaks?.length) await db.streaks.bulkPut(data.streaks);
      if (data.badges?.length) await db.badges.bulkAdd(data.badges);
      if (data.pointEntries?.length) {
        const reasignados = data.pointEntries.map(reasignar);
        await db.pointEntries.bulkAdd(reasignados);
        setTotalPoints(calcularTotalPuntos(reasignados));
      }
    });

    if (data.usuario) {
      await updateProfile({
        displayName: data.usuario.displayName,
        accentColor: data.usuario.accentColor,
      });
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    if (!user || !e.target.files?.length) return;
    const file = e.target.files[0];
    setIsImporting(true);
    try {
      const data = await readBackupFile(file);
      await applyBackup(data);
      await syncReminders();
      alert('Datos importados correctamente. La página se recargará.');
      window.location.reload();
    } catch (error) {
      console.error('Import error:', error);
      const code = error instanceof Error ? error.message : '';
      const message =
        code === 'too_large'
          ? `El archivo es demasiado grande (máximo ${MAX_BACKUP_MB} MB).`
          : code === 'empty_backup'
            ? 'El archivo no tiene hábitos, tareas ni diario para importar.'
            : 'El archivo no es un respaldo válido. No se modificaron tus datos.';
      alert(message);
    } finally {
      setIsImporting(false);
      if (importInputRef.current) importInputRef.current.value = '';
    }
  }

  const resetStreaks = async () => {
    if (!user) return;
    try {
      const habits = await db.habits.where('userId').equals(user.id).primaryKeys();
      const reiniciadaEn = new Date().toISOString();
      await db.streaks.bulkPut(habits.map((habitId) => ({
        habitId,
        rachaActual: 0,
        rachaMaxima: 0,
        estado: 'rota' as const,
        ultimoCheck: '',
        diasGraciaRestantes: 0,
        reiniciadaEn,
      })));
      setConfirmReset(null);
      window.location.reload();
    } catch (e) {
      console.error(e);
    }
  };

  const resetPoints = async () => {
    if (!user) return;
    try {
      await db.pointEntries.where('userId').equals(user.id).delete();
      useHabitStore.setState({ pointEntries: [], totalPoints: 0 });
      setConfirmReset(null);
    } catch (e) {
      console.error(e);
    }
  };

  /** Sale a la bienvenida: sin usuario no queda ningún aviso programado. */
  const leave = async () => {
    logout();
    await syncReminders();
    window.history.replaceState(null, ''); // Al volver se empieza en Inicio.
    window.location.reload();
  };

  const resetApp = async () => {
    if (!user) return;
    try {
      await db.delete();
      await db.open();
      localStorage.clear();
      await leave();
    } catch (e) {
      console.error(e);
    }
  };

  const saveDisplayName = async () => {
    if (!user || !newName.trim()) return;
    try {
      setIsSavingName(true);
      await updateProfile({ displayName: newName.trim() });
      alert('Nombre actualizado correctamente');
    } catch (e) {
      console.error(e);
      alert('Error al guardar nombre');
    } finally {
      setIsSavingName(false);
    }
  };

  function handleConfirm() {
    if (confirmReset === 'streaks') void resetStreaks();
    else if (confirmReset === 'points') void resetPoints();
    else if (confirmReset === 'app') void resetApp();
    else if (confirmReset === 'logout') void leave();
  }

  return (
    <div className="page">
      <header data-enter className="mb-[22px]">
        <h1>Ajustes</h1>
      </header>

      <div className="space-y-8">
        <div data-enter className="card">
          <div className="flex items-center gap-3.5 px-4 py-5">
            <span className="text-secondary"><Icon name="estrella" className="h-9 w-9" /></span>
            <p className="font-display text-[40px] font-bold leading-none tracking-tight">
              {totalPoints} <span className="font-sans text-base font-normal tracking-normal text-text-secondary">puntos</span>
            </p>
          </div>
          <ul className="border-t border-border">
            <SettingsRow icon="grafico" label="Métricas" hint="Progreso, rachas y logros" chevron onClick={() => onNavigateSubPage('metrics')} />
          </ul>
        </div>

        <section>
          <h2 data-enter className="mb-3.5">Perfil</h2>
          <form
            data-enter
            onSubmit={(e) => { e.preventDefault(); void saveDisplayName(); }}
            className="flex items-end gap-2"
          >
            <label className="field flex-1">
              Nombre o apodo
              <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={24} autoComplete="off" className="input" />
            </label>
            <button
              type="submit"
              disabled={isSavingName || !newName.trim() || newName.trim() === user?.displayName}
              className="btn btn-go !min-h-[50px] !w-auto"
            >
              Guardar
            </button>
          </form>
          <div data-enter className="mt-5">
            <p className="mb-2.5 text-sm text-text-secondary">Color de la app</p>
            <AccentPicker value={user?.accentColor} onChange={(accentColor) => void updateProfile({ accentColor })} />
          </div>
        </section>

        <section>
          <h2 data-enter className="mb-3.5">Respaldo</h2>
          <ul data-enter className="card">
            <SettingsRow
              icon="descargar"
              label={isExporting ? 'Exportando…' : 'Exportar'}
              hint="Guarda todo en un archivo"
              disabled={isExporting}
              onClick={() => void handleExport()}
            />
            <SettingsRow
              icon="subir"
              label={isImporting ? 'Importando…' : 'Importar'}
              hint="Reemplaza lo que hay por un respaldo"
              disabled={isImporting}
              onClick={() => importInputRef.current?.click()}
            />
          </ul>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json,text/plain"
            onChange={handleImport}
            className="hidden"
          />
        </section>

        <section>
          <h2 data-enter className="mb-3.5">Empezar de nuevo</h2>
          <ul data-enter className="card">
            <SettingsRow icon="llama" label="Reiniciar rachas" danger onClick={() => setConfirmReset('streaks')} />
            <SettingsRow icon="estrella" label="Reiniciar puntos" danger onClick={() => setConfirmReset('points')} />
            <SettingsRow icon="borrar" label="Borrar todo" danger onClick={() => setConfirmReset('app')} />
          </ul>
        </section>

        <ul data-enter className="card">
          <SettingsRow icon="salir" label="Cerrar sesión" onClick={() => setConfirmReset('logout')} />
        </ul>
      </div>

      <ConfirmationDialog
        open={confirmReset !== null}
        title={confirmReset ? CONFIRMATIONS[confirmReset].title : ''}
        message={confirmReset ? CONFIRMATIONS[confirmReset].message : ''}
        confirmLabel={confirmReset ? CONFIRMATIONS[confirmReset].action : ''}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmReset(null)}
      />
      <ConfirmationDialog
        open={offerTextOnly}
        title="Hay demasiadas fotos"
        message={`Con las fotos, el respaldo pasa de ${MAX_BACKUP_MB} MB. Puedes guardar todo lo demás: hábitos, tareas, rachas y el texto completo del diario. Las fotos se quedan solo en este dispositivo.`}
        confirmLabel="Exportar sin fotos"
        danger={false}
        onConfirm={() => {
          setOfferTextOnly(false);
          void handleExport(true);
        }}
        onCancel={() => setOfferTextOnly(false)}
      />
    </div>
  );
}
