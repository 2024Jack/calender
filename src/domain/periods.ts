import {
  addMonths, addWeeks, addYears, endOfISOWeek, format, getISOWeek, getISOWeekYear,
  isSameMonth, isSameYear, startOfDay, startOfISOWeek, startOfMonth, startOfYear,
} from 'date-fns';

import { dayKey, parseDayKey } from './dates.ts';
import type { EntryKey, Mode } from './entry.ts';

export type PeriodScope = Exclude<EntryKey['scope'], 'day'>;
export type PeriodView = { scope: PeriodScope; mode: Mode; anchor: Date; offset: number };
export const scopes = ['week', 'month', 'year'] as const;
export const scopeNames = { week: '周', month: '月', year: '年' } as const;

export function periodTitle(scope: PeriodScope, mode: Mode) {
  return scopeNames[scope] + '度' + (mode === 'plan' ? '计划' : '总结');
}

export function openPeriod(month: Date, today: Date): PeriodView {
  const current = isSameMonth(month, today);
  return {
    scope: current ? 'week' : 'month',
    mode: 'plan',
    anchor: current ? startOfDay(today) : startOfMonth(month),
    offset: 0,
  };
}

// 始终从同一参考日计算偏移。1 月 31 日经过 2 月再前进，仍能回到 3 月 31 日。
const advance = { week: addWeeks, month: addMonths, year: addYears };
const starts = { week: startOfISOWeek, month: startOfMonth, year: startOfYear };

export function reference(view: PeriodView) {
  return advance[view.scope](view.anchor, view.offset);
}

export function jumpPeriod(view: PeriodView, date: Date): PeriodView {
  const next = { ...view, anchor: startOfDay(date), offset: 0 };
  return validPeriod(next) ? next : view;
}

export function selectPeriod(view: PeriodView, scope: PeriodScope, mode: Mode): PeriodView {
  if (scope === view.scope) return { ...view, mode };
  return { scope, mode, anchor: reference(view), offset: 0 };
}

export function movePeriod(view: PeriodView, direction: -1 | 1): PeriodView {
  const next = { ...view, offset: view.offset + direction };
  return validPeriod(next) ? next : view;
}

function validPeriod(view: PeriodView) {
  const date = reference(view);
  const year = starts[view.scope](date).getFullYear();
  return year >= 1 && year <= 9999 && date.getFullYear() <= 9999;
}

export function describePeriod(view: PeriodView) {
  const start = starts[view.scope](reference(view));
  const startDate = dayKey(start);
  if (view.scope !== 'week') {
    const label = format(start, view.scope === 'month' ? 'yyyy年M月' : 'yyyy年');
    return { startDate, label, range: null };
  }
  const end = endOfISOWeek(start);
  const pattern = isSameYear(start, end) ? 'M月d日' : 'yyyy年M月d日';
  return {
    startDate,
    label: `${getISOWeekYear(start)}年 第${getISOWeek(start)}周`,
    range: `${format(start, pattern)} – ${format(end, pattern)}`,
  };
}

export function periodParams(view: PeriodView) {
  return { scope: view.scope, mode: view.mode, anchor: dayKey(view.anchor), offset: String(view.offset) };
}

export function parsePeriod(params: Partial<Record<keyof PeriodView, string>>, today: Date): PeriodView {
  const scope = scopes.find((item) => item === params.scope);
  const anchor = parseDayKey(params.anchor);
  const offset = Number(params.offset ?? 0);
  if (scope && anchor && Number.isSafeInteger(offset)) {
    const mode = params.mode === 'review' ? 'review' : 'plan';
    const view: PeriodView = { scope, anchor, mode, offset };
    if (validPeriod(view)) return view;
  }
  return openPeriod(today, today);
}
