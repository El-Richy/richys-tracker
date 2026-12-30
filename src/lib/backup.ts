import { Capacitor } from '@capacitor/core';
import type {
  Badge,
  Habit,
  HabitLog,
  JournalEntry,
  LocalUser,
  PointEntry,
  Streak,
  Task,
} from '../types';
import { db } from '../db';
import { getLocalDateStr } from '../utils/dateUtils';
import { backupChunks } from './backupChunks';
import { assertImportableBackupSize, validateBackupRecord } from './backupValidate';

export const BACKUP_VERSION = '2.0.0';

export interface BackupPayload {
  exportadoEn: string;
  version: string;
  usuario?: { displayName: string; accentColor: string };
  /** Solo texto: al importarlo se conservan las fotos que ya estén en el dispositivo. */
  sinFotos?: boolean;
  habitos: Habit[];
  logs: HabitLog[];
  journal: JournalEntry[];
  tasks: Task[];
  streaks: Streak[];
  badges: Badge[];
  pointEntries: PointEntry[];
}

const COLLECTION_KEYS = [
  'habitos',
  'logs',
  'journal',
  'tasks',
  'streaks',
  'badges',
  'pointEntries',
] as const;

export async function collectBackup(user: LocalUser): Promise<BackupPayload> {
  const habitos = await db.habits.where('userId').equals(user.id).toArray();
  const habitIds = habitos.map((h) => h.id);
  const logs = habitIds.length
    ? await db.habitLogs.where('habitId').anyOf(habitIds).toArray()
    : [];
  const [journal, tasks, streaks, badges, pointEntries] = await Promise.all([
    db.journalEntries.where('userId').equals(user.id).toArray(),
    db.tasks.where('userId').equals(user.id).toArray(),
    db.streaks.toArray(),
    db.badges.toArray(),
    db.pointEntries.where('userId').equals(user.id).toArray(),
  ]);

  return {
    exportadoEn: new Date().toISOString(),
    version: BACKUP_VERSION,
    usuario: { displayName: user.displayName, accentColor: user.accentColor },
    habitos,
    logs,
    journal,
    tasks,
    streaks,
    badges,
    pointEntries,
  };
}

const FILE_PREFIX = 'richys-tracker-export-';

function backupFilename(sinFotos = false): string {
  return `${FILE_PREFIX}${getLocalDateStr()}${sinFotos ? '-sin-fotos' : ''}.json`;
}

function isShareCanceled(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /cancel/i.test(message);
}

function downloadInBrowser(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function clearOldExports(): Promise<void> {
  const { Filesystem, Directory } = await import('@capacitor/filesystem');
  const { files } = await Filesystem.readdir({ path: '', directory: Directory.Cache });
  for (const { name } of files) {
    if (name.startsWith(FILE_PREFIX)) await Filesystem.deleteFile({ path: name, directory: Directory.Cache });
  }
}

/** Falla con `too_large` antes de escribir nada si después no se podría importar. */
export async function shareOrDownloadBackup(payload: BackupPayload): Promise<void> {
  let bytes = 0;
  for (const chunk of backupChunks(payload)) {
    bytes += new Blob([chunk]).size;
    assertImportableBackupSize(bytes);
  }

  const filename = backupFilename(payload.sinFotos);
  if (!Capacitor.isNativePlatform()) {
    downloadInBrowser(filename, new Blob([...backupChunks(payload)], { type: 'application/json' }));
    return;
  }

  const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
  const { Share } = await import('@capacitor/share');
  await clearOldExports().catch((error) => console.error('[backup] Failed to clear old exports', error));
  const target = { path: filename, directory: Directory.Cache, encoding: Encoding.UTF8 };
  let uri = '';
  for (const data of backupChunks(payload)) {
    if (uri) await Filesystem.appendFile({ ...target, data });
    else ({ uri } = await Filesystem.writeFile({ ...target, data }));
  }
  try {
    await Share.share({
      title: filename,
      text: "Respaldo de Richy's Tracker",
      url: uri,
      files: [uri],
      dialogTitle: 'Exportar respaldo',
    });
  } catch (error) {
    if (!isShareCanceled(error)) throw error;
  }
}

export function parseBackupJson(text: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('invalid_json');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('invalid_shape');
  }
  const data = validateBackupRecord(parsed as Record<string, unknown>);
  const hasRows = COLLECTION_KEYS.some((key) => data[key].length > 0);
  if (!hasRows) throw new Error('empty_backup');
  return data as unknown as BackupPayload;
}

export async function readBackupFile(file: File): Promise<BackupPayload> {
  assertImportableBackupSize(file.size);
  const text = await file.text();
  return parseBackupJson(text);
}
