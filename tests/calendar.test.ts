import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LunarYear, Solar } from 'lunar-typescript';
import { dayKey, parseDayKey } from '../src/domain/dates.ts';
import { lunarLabel } from '../src/domain/lunar.ts';
import { lunarYears } from '../src/domain/lunarYears.ts';
import { firstPage, glide, landingPage, lastPage, monthAt, pageOf } from '../src/domain/monthMotion.ts';

test('初一显示月名，春节、闰月、中秋和普通日期取本地日历日', () => {
  const values = {
    '2025-07-24': '三十', '2025-07-25': '闰六月', '2025-07-26': '初二',
    '2026-02-16': '廿九', '2026-02-17': '正月', '2026-03-03': '十五',
    '2026-09-25': '十五', '2026-12-09': '冬月', '2026-12-25': '十七',
    '2027-01-08': '腊月',
  };
  for (const [date, expected] of Object.entries(values)) {
    for (const time of ['00:00', '23:59']) {
      assert.equal(lunarLabel(new Date(date + 'T' + time)), expected, date);
    }
  }
});

test('所有农历年首日、月长和闰月位置与生成来源一致', () => {
  for (const [rowIndex, row] of lunarYears.entries()) {
    const year = rowIndex + 1899;
    const months = LunarYear.fromYear(year).getMonthsInYear();
    const start = Solar.fromJulianDay(months[0].getFirstJulianDay());
    assert.equal(dayKey(new Date(year, 0, 1 + row[0])), start.toYmd());
    assert.deepEqual(row.slice(1), months.map((m) => Math.sign(m.getMonth()) * m.getDayCount()));
  }
});

test('公历 1900 到 2100 年每天都有农历，范围之外只显示公历', () => {
  for (const y of [1899, 2101]) assert.equal(lunarLabel(new Date(y, 5, 1)), '');
  for (let day = new Date(1900, 0, 1, 12); day.getFullYear() <= 2100; day.setDate(day.getDate() + 1)) {
    assert.ok(lunarLabel(day));
  }
});

test('连续月份坐标在年界、闰月与首尾年份均可往返', () => {
  assert.equal(dayKey(monthAt(firstPage)), '0001-01-01');
  assert.equal(dayKey(monthAt(lastPage)), '9999-12-01');
  const december = pageOf(parseDayKey('2026-12-25')!);
  assert.equal(dayKey(monthAt(december + 1)), '2027-01-01');
  for (const page of [firstPage, -1, 0, 1, december, lastPage]) {
    assert.equal(pageOf(monthAt(page)), page);
  }
});

test('短拖回弹、快扫翻页、反向松手、首尾边界和连续翻月', () => {
  const page = 320;
  assert.equal(landingPage(page, -30, -150, 640), page);
  assert.equal(landingPage(page, -36, -850, 640), page + 1);
  assert.equal(landingPage(page, 120, 50, 640), page - 1);
  assert.equal(landingPage(page, 120, -600, 640), page);
  assert.equal(landingPage(firstPage, 110, 500, 640), firstPage);
  assert.equal(landingPage(lastPage, -110, -500, 640), lastPage);
  assert.equal(landingPage(landingPage(page, -150, -750, 390), -140, -300, 390), page + 2);
});

test('减速曲线从原位置起步，单调前进，停止前不回摆', () => {
  for (const v of [-12, -2, 0, 1, 3, 10]) {
    const { easing, duration } = glide(310.4, 311, v);
    assert.ok(duration >= 140 && duration <= 345);
    assert.equal(easing(0), 0);
    assert.equal(easing(1), 1);
    for (let i = 1; i <= 100; i++) assert.ok(easing(i / 100) >= easing((i - 1) / 100));
    assert.ok(1 - easing(0.999) < 0.00001);
  }
});
