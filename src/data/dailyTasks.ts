import { parseDayKey } from '../domain/dates.ts';
import type { Database } from './database.ts';

export type DailyTask = { id: string; title: string; completedOn: string | null };

// 只看设备当地的今天。无需定时写库，也不依赖应用在午夜运行。
export function isDoneToday(task: DailyTask, today: string) {
  return task.completedOn === today;
}

export function readDailyTasks(db: Database) {
  return db.getAllAsync<DailyTask>(
    'SELECT id, title, completed_on AS completedOn FROM daily_tasks ORDER BY rowid',
  );
}

// 同一 ID 的后续操作只能改变完成日期。新增后立即勾选也能合并为一次写入。
export async function saveDailyTask(db: Database, task: DailyTask) {
  if (!task.id || !task.title.trim()) throw new Error('请输入事项');
  if (task.completedOn !== null && !parseDayKey(task.completedOn)) throw new Error('完成日期无效');
  await db.runAsync(
    `INSERT INTO daily_tasks (id, title, completed_on) VALUES (?, ?, NULLIF(?, ''))
     ON CONFLICT (id) DO UPDATE SET completed_on = excluded.completed_on`,
    task.id, task.title.trim(), task.completedOn ?? '',
  );
}

export async function deleteDailyTask(db: Database, id: string) {
  await db.runAsync('DELETE FROM daily_tasks WHERE id = ?', id);
}
