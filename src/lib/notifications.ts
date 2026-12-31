import { Capacitor, registerPlugin } from '@capacitor/core';
import { db } from '../db';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';
import { getLocalDateStr } from '../utils/dateUtils';
import { nextFire, planReminders, type Reminder } from './reminderPlan';

interface NativeReminder {
  id: number;
  title: string;
  body: string;
  hour: number;
  minute: number;
  days: number[];
  date: string | null;
  from: string | null;
  /** Si el teléfono estaba apagado a la hora, avisa al encender. */
  late: boolean;
}

interface ReminderPlugin {
  /** Reemplaza todos los avisos del teléfono por estos. */
  sync(options: {
    reminders: NativeReminder[];
    ask: boolean;
    /** Se acaba de guardar un aviso: si faltan las alarmas exactas, abre sus ajustes. */
    confirm: boolean;
  }): Promise<{ ok: boolean; exact?: boolean }>;
}

const NativeReminders = registerPlugin<ReminderPlugin>('Reminder');

const TITLE = "Richy's Tracker";

function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

const PREFIX: Record<Reminder['kind'], number> = { habit: 1, task: 2, risk: 3 };

/**
 * FNV-1a hash del UUID (32 bits) reducido a un espacio de 90 000 valores
 * por prefijo.  Prefijo:
 *   1xxx → hábito,  2xxx → tarea,  3xxx → riesgo (racha en peligro)
 */
function hashId(uuid: string, prefix: number): number {
  let hash = 2166136261; // FNV-1a offset basis
  for (let i = 0; i < uuid.length; i++) {
    hash ^= uuid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = ((hash >>> 0) % 90000);
  return prefix * 100000 + num;
}

async function applyNative(plan: Reminder[], ask: boolean, confirm: boolean): Promise<boolean> {
  const result = await NativeReminders.sync({
    reminders: plan.map(({ key, kind, body, hour, minute, days, date, from }) => ({
      id: hashId(key, PREFIX[kind]),
      title: TITLE,
      body,
      hour,
      minute,
      days,
      date,
      from,
      late: kind === 'task',
    })),
    ask,
    confirm,
  });
  return result.ok;
}

// ── Web (setTimeout + Notification API; solo con la app abierta) ─────────

const HOUR_MS = 60 * 60 * 1000;
let webPlan: Reminder[] = [];
let webTimer: ReturnType<typeof setTimeout> | undefined;

async function showWeb(body: string): Promise<void> {
  if (Notification.permission !== 'granted') return;
  const options = { body, icon: `${import.meta.env.BASE_URL}favicon.png` };
  try {
    // Chrome en Android solo deja mostrar avisos a través del service worker.
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(TITLE, options);
    else new Notification(TITLE, options);
  } catch (error) {
    console.error('[notifications] Failed to show web notification', error);
  }
}

function armWeb(): void {
  clearTimeout(webTimer);
  const now = new Date();
  const upcoming = webPlan
    .map((reminder) => ({ reminder, at: nextFire(reminder, now)?.getTime() ?? Infinity }))
    .filter(({ at }) => at !== Infinity);
  if (upcoming.length === 0) return;
  const next = Math.min(...upcoming.map(({ at }) => at));
  // Tramos cortos: setTimeout se desborda pasados 24 días y se atrasa si el equipo duerme.
  webTimer = setTimeout(() => {
    const lateBy = Date.now() - next;
    if (lateBy >= 0) {
      for (const { reminder, at } of upcoming) {
        if (at === next && (lateBy < HOUR_MS || reminder.kind === 'task')) void showWeb(reminder.body);
      }
    }
    armWeb();
  }, Math.min(next - now.getTime(), HOUR_MS));
}

async function applyWeb(plan: Reminder[], ask: boolean): Promise<boolean> {
  webPlan = plan;
  if (typeof Notification === 'undefined') return false;
  armWeb();
  if (ask && plan.length > 0 && Notification.permission === 'default') {
    await Notification.requestPermission();
  }
  return Notification.permission === 'granted';
}

// ── API pública ─────────────────────────────────────────

export function notificationBlockReason(): string | null {
  if (isNativePlatform()) return null;
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return 'En el navegador, las notificaciones solo funcionan por HTTPS. Esta dirección HTTP no puede enviarlas. La app Android sí.';
  }
  if (typeof Notification === 'undefined') {
    return 'Este navegador no puede mostrar notificaciones.';
  }
  return null;
}

async function readPlan(): Promise<Reminder[]> {
  const user = useAuthStore.getState().user;
  if (!user) return [];
  const now = new Date();
  const [habits, tasks, logs, streaks] = await Promise.all([
    db.habits.where('userId').equals(user.id).toArray(),
    db.tasks.where('userId').equals(user.id).toArray(),
    db.habitLogs.where('fecha').equals(getLocalDateStr(now)).toArray(),
    db.streaks.toArray(),
  ]);
  return planReminders({ habits, tasks, logs, streaks, now });
}

let queue: Promise<void> = Promise.resolve();
let lastApplied = '';

interface SyncOptions {
  /** Pedir permiso de notificaciones si falta. */
  ask?: boolean;
  /** La persona acaba de guardar este aviso: se confirma en pantalla, o se explica por qué no sonará. */
  confirm?: string | null;
}

/**
 * Deja programado exactamente lo que dicen los datos guardados y cancela lo
 * demás. Se llama después de cualquier cambio en hábitos, tareas o marcas.
 */
export function syncReminders({ ask = false, confirm = null }: SyncOptions = {}): Promise<void> {
  const { showToast } = useUiStore.getState();
  // En fila y leyendo dentro de su turno: el último cambio siempre gana.
  queue = queue.then(async () => {
    try {
      const plan = await readPlan();
      const signature = JSON.stringify(plan);
      if (signature === lastApplied && !ask && !confirm) return;
      const ok = isNativePlatform()
        ? await applyNative(plan, ask, confirm !== null)
        : await applyWeb(plan, ask);
      lastApplied = signature;
      if (!confirm) return;
      if (ok) showToast(`Recordatorio activado. ${confirm}`, 'success');
      else showToast(notificationBlockReason() ?? "Para que el recordatorio suene, acepta las notificaciones de Richy's Tracker.", 'error');
    } catch (error) {
      console.error('[notifications] Failed to sync reminders', error);
      if (confirm) {
        showToast('No se pudo activar el recordatorio. Revisa que las notificaciones y las alarmas estén permitidas.', 'error');
      }
    }
  });
  return queue;
}
