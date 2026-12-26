import { lunarYears } from './lunarYears.ts';

const months = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const days = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

// 按屏幕上的本地年月日算天数，避免跨时区和夏令时影响农历日期。
export function lunarLabel(date: Date): string {
  let year = date.getFullYear();
  if (year < 1900 || year > 2100) return '';
  const localDay = Date.UTC(year, date.getMonth(), date.getDate());
  let row = lunarYears[year - 1899];
  let offset = (localDay - Date.UTC(year, 0, 1)) / 86400000 - row[0];
  if (offset < 0) {
    year--;
    row = lunarYears[year - 1899];
    offset = (localDay - Date.UTC(year, 0, 1)) / 86400000 - row[0];
  }
  let month = -1;
  for (let i = 1; i < row.length; i++) {
    const leap = row[i] < 0;
    if (!leap) month++;
    if (offset === 0) return (leap ? '闰' : '') + months[month] + '月';
    if (offset < Math.abs(row[i])) return days[offset];
    offset -= Math.abs(row[i]);
  }
  return '';
}
