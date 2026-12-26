import { writeFileSync } from 'node:fs';
import { LunarYear, Solar } from 'lunar-typescript';

// 只在更新对照表时运行。表从前一农历年开始，覆盖 1900 年春节之前的日期。
const rows = [
  '// 由 npm run generate:lunar 生成。首列是春节距离当年元旦的天数，其余为各月长度，负数表示闰月。',
  'export const lunarYears: readonly (readonly number[])[] = [',
];
for (let year = 1899; year <= 2100; year++) {
  const months = LunarYear.fromYear(year).getMonthsInYear();
  const first = Solar.fromJulianDay(months[0].getFirstJulianDay());
  const offset = (Date.UTC(year, first.getMonth() - 1, first.getDay()) - Date.UTC(year, 0, 1)) / 86400000;
  const days = months.map((month) => Math.sign(month.getMonth()) * month.getDayCount());
  rows.push('  [' + [offset, ...days].join(', ') + '], // ' + year);
}
rows.push('];', '');
writeFileSync(new URL('../src/domain/lunarYears.ts', import.meta.url), rows.join('\n'));
