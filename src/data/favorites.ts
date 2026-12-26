import { parseDayKey } from '../domain/dates.ts';
import type { Database } from './database.ts';

export type FavoriteDay = { date: string; note: string };

export async function readFavorites(db: Database) {
  return db.getAllAsync<FavoriteDay>(
    'SELECT date, note FROM favorite_days WHERE active = 1 ORDER BY date',
  );
}

// 只翻转收藏状态，保留用户写过的批注。切换只需一条原子 SQL。
export async function toggleFavorite(db: Database, date: string) {
  if (!parseDayKey(date)) throw new Error('无效的收藏日期');
  await db.runAsync(
    `INSERT INTO favorite_days (date) VALUES (?)
     ON CONFLICT (date) DO UPDATE SET active = 1 - active`, date,
  );
}

// 列表的书签只执行取消操作，重复点击或重试也不会把日期重新加入收藏。
export async function removeFavorite(db: Database, date: string) {
  if (!parseDayKey(date)) throw new Error('无效的收藏日期');
  await db.runAsync('UPDATE favorite_days SET active = 0 WHERE date = ?', date);
}

export async function writeFavoriteNote(db: Database, date: string, note: string) {
  if (!parseDayKey(date)) throw new Error('无效的收藏日期');
  await db.runAsync('UPDATE favorite_days SET note = ? WHERE date = ?', note, date);
}
