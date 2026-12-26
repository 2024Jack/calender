import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey } from '../src/domain/dates.ts';
import { jumpParts, parseJump, stepJump } from '../src/domain/jump.ts';
import {
  describePeriod, jumpPeriod, movePeriod, openPeriod, parsePeriod, periodParams, periodTitle,
  reference, scopes, selectPeriod,
} from '../src/domain/periods.ts';

const today = new Date(2026, 11, 25, 21, 40);
const week = openPeriod(today, today);

test('跳转六种视图清除旧偏移，保留模式，跳转后前后翻页以新时间为准', () => {
  const targets = { week: '2020-12-28', month: '2021-01-01', year: '2021-01-01' };
  for (const scope of scopes) {
    for (const mode of ['plan', 'review'] as const) {
      const prior = movePeriod(selectPeriod(week, scope, mode), -1);
      const next = jumpPeriod(prior, new Date(2021, 0, 2));
      assert.equal(next.mode, mode);
      assert.equal(next.offset, 0);
      assert.equal(next.scope, scope);
      assert.equal(describePeriod(next).startDate, targets[scope]);
      assert.deepEqual(parsePeriod(periodParams(next), today), next);
      assert.deepEqual(movePeriod(movePeriod(next, 1), -1), next);
    }
  }
  assert.deepEqual(jumpParts('week', reference(movePeriod(week, 1))), ['2026', '53']);
});

test('周次与日期互转处理跨年，拒绝不存在的第 53 周，切换年份时自动收至年末', () => {
  const end = parseJump('week', ['2026', '53'])!;
  assert.equal(dayKey(end), '2026-12-28');
  assert.deepEqual(jumpParts('week', new Date(2027, 0, 3)), ['2026', '53']);
  assert.deepEqual(jumpParts('week', stepJump('week', end, 1, 1)!), ['2027', '1']);
  assert.deepEqual(jumpParts('week', stepJump('week', end, 0, 1)!), ['2027', '52']);
  assert.equal(dayKey(parseJump('week', ['2025', '1'])!), '2024-12-30');
  for (const invalid of ['0', '53', '54', '']) assert.equal(parseJump('week', ['2025', invalid]), null);
});

test('月份、年份可直接输入，日期保留闰年校验和四位年份边界', () => {
  assert.equal(dayKey(parseJump('month', ['2024', '2'])!), '2024-02-01');
  assert.equal(dayKey(parseJump('year', ['0001'])!), '0001-01-01');
  assert.equal(parseJump('month', ['2024', '13']), null);
  assert.equal(parseJump('year', ['0000']), null);
  assert.equal(parseJump('year', ['202']), null);
  assert.equal(parseJump('day', ['2025', '02', '29']), null);
  assert.equal(dayKey(parseJump('day', ['2024', '2', '29'])!), '2024-02-29');
  assert.equal(stepJump('year', parseJump('year', ['9999'])!, 0, 1), null);
});

test('本月打开本周，其他月份打开对应月度计划', () => {
  assert.equal(week.scope, 'week');
  assert.equal(week.mode, 'plan');
  assert.equal(dayKey(week.anchor), '2026-12-25');
  assert.deepEqual(describePeriod(week), {
    startDate: '2026-12-21', label: '2026年 第52周', range: '12月21日 – 12月27日',
  });
  const other = openPeriod(new Date(2027, 1, 24), today);
  assert.equal(other.scope, 'month');
  assert.equal(dayKey(other.anchor), '2027-02-01');
  assert.equal(describePeriod(other).label, '2027年2月');
});

test('跨年周用 ISO 周所属年份，显示两端年份，前后切换保持总结模式', () => {
  const last = movePeriod(selectPeriod(week, 'week', 'review'), 1);
  assert.deepEqual(describePeriod(last), {
    startDate: '2026-12-28', label: '2026年 第53周', range: '2026年12月28日 – 2027年1月3日',
  });
  const first = movePeriod(last, 1);
  assert.equal(first.mode, 'review');
  assert.equal(describePeriod(first).label, '2027年 第1周');
  assert.equal(describePeriod(movePeriod(first, -1)).startDate, '2026-12-28');
  assert.equal(describePeriod(openPeriod(new Date(2024, 11, 31), new Date(2024, 11, 31))).label, '2025年 第1周');
});

test('切换周、月和年时保留参考日期，六种视图能通过路由参数恢复', () => {
  const names = new Set<string>();
  for (const scope of scopes) {
    for (const mode of ['plan', 'review'] as const) {
      const selected = selectPeriod(week, scope, mode);
      names.add(periodTitle(scope, mode));
      const navigated = movePeriod(selected, 1);
      assert.deepEqual(parsePeriod(periodParams(navigated), today), navigated);
      const back = selectPeriod(selected, 'week', 'plan');
      assert.equal(describePeriod(back).startDate, '2026-12-21');
    }
  }
  assert.equal(names.size, 6);
});

test('1 月 31 日经过短月后不漂移，闰日往返也能恢复', () => {
  const jan = selectPeriod({ ...week, anchor: new Date(2026, 0, 31) }, 'month', 'plan');
  const feb = movePeriod(jan, 1);
  assert.equal(dayKey(selectPeriod(feb, 'week', 'plan').anchor), '2026-02-28');
  assert.equal(dayKey(selectPeriod(movePeriod(feb, 1), 'week', 'plan').anchor), '2026-03-31');
  assert.deepEqual(movePeriod(feb, -1), jan);
  const leap = selectPeriod({ ...week, anchor: new Date(2024, 1, 29) }, 'year', 'review');
  assert.equal(describePeriod(leap).startDate, '2024-01-01');
  assert.equal(dayKey(selectPeriod(movePeriod(leap, 1), 'month', 'review').anchor), '2025-02-28');
  assert.deepEqual(movePeriod(movePeriod(leap, 1), -1), leap);
});

test('无效周期链接回到本周，过大的偏移不产生非法起始日', () => {
  assert.deepEqual(parsePeriod({}, today), week);
  const params = periodParams(week);
  assert.deepEqual(parsePeriod({ ...params, anchor: '2026-02-29' }, today), week);
  assert.deepEqual(parsePeriod({ ...params, offset: '1e99' }, today), week);
  assert.deepEqual(parsePeriod({ ...params, scope: 'quarter' }, today), week);
});
