import {
  addDays, addMonths, addWeeks, addYears, getISOWeek, getISOWeeksInYear, getISOWeekYear, startOfISOWeek,
} from 'date-fns';
import { dayKey, parseDayKey } from './dates.ts';
import type { EntryKey } from './entry.ts';

export type JumpScope = EntryKey['scope'];

export function jumpParts(scope: JumpScope, date: Date) {
  if (scope === 'week') {
    return [String(getISOWeekYear(date)).padStart(4, '0'), String(getISOWeek(date))];
  }
  return dayKey(date).split('-').slice(0, scope === 'year' ? 1 : scope === 'month' ? 2 : 3);
}

export function parseJump(scope: JumpScope, parts: string[]) {
  const [year, second = '', day = ''] = parts;
  if (!/^\d{4}$/.test(year) || year === '0000') return null;
  if (scope === 'year') return parseDayKey(year + '-01-01');
  if (!/^\d{1,2}$/.test(second)) return null;
  if (scope === 'week') {
    // ISO 周所属年以 1 月 4 日所在周为第一周，周一可能落在上一自然年。
    const jan4 = parseDayKey(year + '-01-04');
    const week = Number(second);
    if (!jan4 || week < 1 || week > getISOWeeksInYear(jan4)) return null;
    return addWeeks(startOfISOWeek(jan4), week - 1);
  }
  if (scope === 'day' && !/^\d{1,2}$/.test(day)) return null;
  return parseDayKey([year, second.padStart(2, '0'), scope === 'day' ? day.padStart(2, '0') : '01'].join('-'));
}

export function stepJump(scope: JumpScope, current: Date, index: number, amount: number) {
  if (scope === 'week' && index === 0) {
    const year = String(getISOWeekYear(current) + amount).padStart(4, '0');
    return parseJump('week', [year, String(getISOWeek(current))]) ?? parseJump('week', [year, '52']);
  }
  const next = scope === 'week' ? addWeeks(current, amount)
    : [addYears, addMonths, addDays][index](current, amount);
  const year = scope === 'week' ? getISOWeekYear(next) : next.getFullYear();
  return year >= 1 && year <= 9999 ? next : null;
}
