import type { Table } from 'dexie';
import { db } from '../db';
import { generateId } from '../utils/idUtils';

/**
 * Los datos viven en este dispositivo y son de una sola persona. Al entrar de
 * nuevo tras «Cerrar sesión» se retoman los que ya había: devuelve el id del
 * dueño y pasa a ese id lo que haya quedado de sesiones anteriores.
 */
export async function adoptLocalData(): Promise<string> {
  const tables = [db.habits, db.tasks, db.journalEntries, db.pointEntries] as Table<{ userId: string }, string>[];
  return db.transaction('rw', tables, async () => {
    const count = new Map<string, number>();
    for (const table of tables) {
      await table.orderBy('userId').eachKey((key) => {
        const id = String(key);
        count.set(id, (count.get(id) ?? 0) + 1);
      });
    }
    const [owner] = [...count].sort((a, b) => b[1] - a[1])[0] ?? [];
    if (!owner) return generateId();
    if (count.size > 1) {
      for (const table of tables) {
        await table.where('userId').notEqual(owner).modify({ userId: owner });
      }
    }
    return owner;
  });
}
