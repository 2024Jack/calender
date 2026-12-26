import {
  eachDayOfInterval,
  endOfISOWeek,
  endOfMonth,
  format,
  getISODay,
  isValid,
  parseISO,
  startOfDay,
  startOfISOWeek,
  startOfMonth,
} from 'date-fns';

export const weekdays = ['一', '二', '三', '四', '五', '六', '日'] as const;

// 日历日期只用设备所在地的年月日，不能用 UTC 时间戳截取前十位。
export function dayKey(date: Date) {
  return format(date, 'yyyy-MM-dd');
}

// 相邻月份的预加载网格可能跨到公元前或五位年份，SQLite 比较需要四位年份。
export function markerBounds(first: Date, last: Date) {
  return [
    first.getFullYear() < 1 ? '0001-01-01' : dayKey(first),
    last.getFullYear() > 9999 ? '9999-12-31' : dayKey(last),
  ] as const;
}

export function parseDayKey(key: string | undefined) {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const date = parseISO(key);
  return isValid(date) && dayKey(date) === key ? date : null;
}

export function dayLabel(date: Date) {
  return `${format(date, 'yyyy年M月d日')} 周${weekdays[getISODay(date) - 1]}`;
}

export function initialMode(date: Date, today: Date): 'review' | 'plan' {
  return startOfDay(date) < startOfDay(today) ? 'review' : 'plan';
}

export function monthWeeks(month: Date) {
  const days = eachDayOfInterval({
    start: startOfISOWeek(startOfMonth(month)),
    end: endOfISOWeek(endOfMonth(month)),
  });
  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  return weeks;
}
