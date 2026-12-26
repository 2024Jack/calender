import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey, dayLabel, initialMode, markerBounds, monthWeeks, parseDayKey } from '../src/domain/dates.ts';

test('预加载相邻月份时，查询上下界保持在有效的四位年份内', () => {
  const low = parseDayKey('0001-01-01')!;
  const high = parseDayKey('9999-12-31')!;
  const day = 86400000;
  assert.deepEqual(markerBounds(new Date(low.getTime() - day), new Date(high.getTime() + day)),
    ['0001-01-01', '9999-12-31']);
  assert.deepEqual(markerBounds(new Date(2026, 10, 30), new Date(2027, 0, 3)),
    ['2026-11-30', '2027-01-03']);
});

test('本地日期可以往返，午夜前后不会因为 UTC 偏移一天', () => {
  assert.equal(dayKey(new Date(2026, 11, 25, 0, 1)), '2026-12-25');
  assert.equal(dayKey(new Date(2026, 11, 25, 23, 59)), '2026-12-25');
  assert.equal(parseDayKey('2026-12-25')?.getHours(), 0);
  assert.equal(dayLabel(new Date(2026, 11, 25)), '2026年12月25日 周五');
});

test('接收闰日，拒绝非法日期和格式错误的路由参数', () => {
  assert.equal(parseDayKey('2024-02-29')?.getDate(), 29);
  for (const key of [undefined, '', '2026-02-29', '2026-04-31', '2026-13-01', '2026-2-1']) {
    assert.equal(parseDayKey(key), null);
  }
});

test('进入过去默认总结，今天和未来默认计划', () => {
  const now = new Date(2026, 11, 25, 15);
  assert.equal(initialMode(new Date(2026, 11, 24, 23, 59), now), 'review');
  assert.equal(initialMode(new Date(2026, 11, 25), now), 'plan');
  assert.equal(initialMode(new Date(2027, 0, 1), now), 'plan');
});

test('跨年网格从周一到周日，补足相邻月份的日期', () => {
  const days = monthWeeks(new Date(2026, 11, 25)).flat().map(dayKey);
  assert.equal(days[0], '2026-11-30');
  assert.equal(days.at(-1), '2027-01-03');
  assert.equal(days.length, 35);
});

test('连续十年的每个月均完整覆盖，闰年和四、五、六行月历都正确', () => {
  const counts = new Set<number>();
  for (let year = 2024; year < 2034; year++) {
    for (let month = 0; month < 12; month++) {
      const weeks = monthWeeks(new Date(year, month, 15));
      counts.add(weeks.length);
      for (const week of weeks) {
        assert.equal(week.length, 7);
        assert.equal(week[0].getDay(), 1);
        assert.equal(week[6].getDay(), 0);
      }
      const actual = weeks.flat().filter((d) => d.getMonth() === month).map((d) => d.getDate());
      const length = new Date(year, month + 1, 0).getDate();
      assert.deepEqual(actual, Array.from({ length }, (_, index) => index + 1));
    }
  }
  assert.deepEqual(counts, new Set([4, 5, 6]));
});
