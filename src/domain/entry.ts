import { parseDayKey } from './dates.ts';

export type Mode = 'plan' | 'review';
export type Task = { id: string; title: string; done: boolean };
export type Draft = { tasks: Task[]; text: string };
export type EntryDrafts = Record<Mode, Draft>;
export type EntryKey = {
  scope: 'day' | 'week' | 'month' | 'year';
  startDate: string;
  mode: Mode;
};
export type Entry = EntryKey & Draft & { updatedAt: string };
export type Markers = Record<string, { plan?: boolean; review?: boolean; favorite?: boolean }>;

export function emptyDrafts(): EntryDrafts {
  return { plan: { tasks: [], text: '' }, review: { tasks: [], text: '' } };
}

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;

export function validateKey(key: EntryKey) {
  const date = parseDayKey(key.startDate);
  if (!date || (key.scope === 'week' && date.getDay() !== 1) ||
      (key.scope === 'month' && date.getDate() !== 1) ||
      (key.scope === 'year' && (date.getDate() !== 1 || date.getMonth() !== 0))) {
    throw new Error('无效的记录起始日期');
  }
}

export function validateTasks(key: EntryKey, value: unknown): asserts value is Task[] {
  if (!Array.isArray(value) || (key.scope === 'day' && key.mode === 'review' && value.length)) {
    throw new Error('清单格式与记录类型不符');
  }
  const ids = new Set<string>();
  for (const task of value) {
    if (!task || typeof task.id !== 'string' || !uuid.test(task.id) || ids.has(task.id) ||
        typeof task.title !== 'string' || !task.title.trim() || typeof task.done !== 'boolean') {
      throw new Error('清单内容无效');
    }
    ids.add(task.id);
  }
}

// 输入中的空白行仍可获得焦点，但不会产生数据库记录或日历圆点。
export function toEntry(key: EntryKey, draft: Draft): Entry | null {
  validateKey(key);
  const tasks = draft.tasks.filter((task) => task.title.trim().length > 0);
  validateTasks(key, tasks);
  if (!tasks.length && !draft.text.trim()) return null;
  return { ...key, tasks, text: draft.text, updatedAt: new Date().toISOString() };
}
