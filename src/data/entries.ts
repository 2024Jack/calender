import { emptyDrafts, toEntry, validateKey, validateTasks } from '../domain/entry.ts';
import type { EntryDrafts, Draft, EntryKey, Markers, Mode } from '../domain/entry.ts';
import type { Database } from './database.ts';

export async function readEntries(
  db: Database, scope: EntryKey['scope'], startDate: string,
): Promise<EntryDrafts> {
  const drafts = emptyDrafts();
  validateKey({ scope, startDate, mode: 'plan' });
  const rows = await db.getAllAsync<{ mode: Mode; tasks_json: string; text: string }>(
    'SELECT mode, tasks_json, text FROM entries WHERE scope = ? AND start_date = ?', scope, startDate,
  );
  for (const row of rows) {
    const tasks: unknown = JSON.parse(row.tasks_json);
    validateTasks({ scope, startDate, mode: row.mode }, tasks);
    drafts[row.mode] = { tasks, text: row.text };
  }
  return drafts;
}

export async function writeEntry(db: Database, key: EntryKey, draft: Draft) {
  const entry = toEntry(key, draft);
  const identity = [key.scope, key.startDate, key.mode];
  if (!entry) {
    await db.runAsync(
      'DELETE FROM entries WHERE scope = ? AND start_date = ? AND mode = ?', ...identity,
    );
    return;
  }
  await db.runAsync(
    `INSERT INTO entries (scope, start_date, mode, tasks_json, text, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (scope, start_date, mode) DO UPDATE SET
       tasks_json = excluded.tasks_json, text = excluded.text, updated_at = excluded.updated_at`,
    ...identity, JSON.stringify(entry.tasks), entry.text, entry.updatedAt,
  );
}

export async function readMarkers(db: Database, first: string, last: string): Promise<Markers> {
  const rows = await db.getAllAsync<{ start_date: string; mode: Mode | 'favorite' }>(
    `SELECT start_date, mode FROM entries
      WHERE scope = 'day' AND start_date BETWEEN ? AND ?
     UNION ALL
     SELECT date, 'favorite' FROM favorite_days
      WHERE active = 1 AND date BETWEEN ? AND ?`,
    first, last, first, last,
  );
  const markers: Markers = {};
  for (const { start_date: date, mode } of rows) {
    const mark = markers[date] ??= {};
    mark[mode] = true;
  }
  return markers;
}
