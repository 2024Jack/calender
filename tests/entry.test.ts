import assert from 'node:assert/strict';
import { mkdtempDisposableSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { initializeDatabase, type Database } from '../src/data/database.ts';
import { deleteDailyTask, isDoneToday, readDailyTasks, saveDailyTask } from '../src/data/dailyTasks.ts';
import { readEntries, readMarkers, writeEntry } from '../src/data/entries.ts';
import { readFavorites, removeFavorite, toggleFavorite, writeFavoriteNote } from '../src/data/favorites.ts';
import { emptyDrafts, toEntry, type EntryKey } from '../src/domain/entry.ts';

function open(path = ':memory:') {
  const sqlite = new DatabaseSync(path);
  const db: Database = {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, ...params) { return sqlite.prepare(sql).run(...params); },
    async getAllAsync<T>(sql: string, ...params: string[]) {
      return sqlite.prepare(sql).all(...params) as T[];
    },
  };
  return { db, close: () => sqlite.close() };
}

const date = '2026-12-25';
const plan: EntryKey = { scope: 'day', startDate: date, mode: 'plan' };
const review: EntryKey = { ...plan, mode: 'review' };
const task = { id: '88c01326-73d1-44cc-a30d-30be0d4c35c6', title: '散步', done: false };
const summary = { tasks: [], text: "今天的复盘\nMei's 笔记 🌱" };

test('从版本 1 升级和再次打开数据库会保留已有记录、收藏和批注', async () => {
  const temp = mkdtempDisposableSync(join(tmpdir(), 'rixu-upgrade-'));
  const file = join(temp.path, 'schedule.db');
  const note = "Mei's 生日\n订蛋糕 🎂";
  try {
    const old = open(file);
    try {
      await initializeDatabase(old.db);
      await writeEntry(old.db, plan, summary);
      await writeEntry(old.db, { ...review, scope: 'month', startDate: '2026-12-01' }, summary);
      await old.db.execAsync('DROP TABLE daily_tasks; DROP TABLE favorite_days; PRAGMA user_version = 1;');
      await initializeDatabase(old.db);
      assert.deepEqual(await readFavorites(old.db), []);
      await toggleFavorite(old.db, date);
      await writeFavoriteNote(old.db, date, note);
    } finally { old.close(); }
    const { db, close } = open(file);
    try {
      await initializeDatabase(db);
      assert.equal((await db.getAllAsync<{ user_version: number }>('PRAGMA user_version'))[0].user_version, 3);
      assert.deepEqual((await readEntries(db, 'day', date)).plan, summary);
      assert.deepEqual((await readEntries(db, 'month', '2026-12-01')).review, summary);
      assert.deepEqual((await readFavorites(db)).map((item) => ({ ...item })), [{ date, note }]);
    } finally { close(); }
  } finally { temp.remove(); }
});

test('从版本 2 升级时保留计划与收藏，清单初始为空且不影响月历标记', async (t) => {
  const { db, close } = open();
  t.after(close);
  await initializeDatabase(db);
  await writeEntry(db, plan, summary);
  await toggleFavorite(db, date);
  await writeFavoriteNote(db, date, '生日');
  await db.execAsync('DROP TABLE daily_tasks; PRAGMA user_version = 2;');
  await initializeDatabase(db);
  assert.deepEqual(await readDailyTasks(db), []);
  await saveDailyTask(db, { id: 'a', title: '散步', completedOn: '2026-12-26' });
  await initializeDatabase(db);
  assert.equal((await readDailyTasks(db)).length, 1);
  assert.deepEqual((await readEntries(db, 'day', date)).plan, summary);
  assert.equal((await readFavorites(db))[0].note, '生日');
  assert.deepEqual(await readMarkers(db, date, '2026-12-26'), { [date]: { plan: true, favorite: true } });
});

test('清单重启后保留顺序和当天勾选，跨零点或数天后仅完成状态重置', async () => {
  const temp = mkdtempDisposableSync(join(tmpdir(), 'rixu-daily-'));
  const file = join(temp.path, 'schedule.db');
  const one = { id: 'z', title: '散步', completedOn: null };
  const two = { id: 'a', title: '早起', completedOn: null };
  try {
    const first = open(file);
    try {
      await initializeDatabase(first.db);
      await saveDailyTask(first.db, one);
      await saveDailyTask(first.db, two);
      await saveDailyTask(first.db, { ...one, completedOn: '2026-12-31' });
    } finally { first.close(); }
    const { db, close } = open(file);
    try {
      await initializeDatabase(db);
      const tasks = await readDailyTasks(db);
      assert.deepEqual(tasks.map((item) => item.title), ['散步', '早起']);
      assert.deepEqual(tasks.map((item) => isDoneToday(item, '2026-12-31')), [true, false]);
      for (const next of ['2027-01-01', '2027-01-04']) {
        assert.deepEqual(tasks.map((item) => isDoneToday(item, next)), [false, false]);
      }
      await saveDailyTask(db, { ...one, completedOn: '2027-01-04' });
      assert.equal(isDoneToday((await readDailyTasks(db))[0], '2027-01-04'), true);
      await saveDailyTask(db, one);
      assert.equal((await readDailyTasks(db))[0].completedOn, null);
      await deleteDailyTask(db, 'z');
      assert.deepEqual((await readDailyTasks(db)).map((item) => ({ ...item })), [two]);
    } finally { close(); }
  } finally { temp.remove(); }
});

test('清单拒绝空白内容、非法日期，勾选不会更改已有事项名称', async (t) => {
  const { db, close } = open();
  t.after(close);
  await initializeDatabase(db);
  const item = { id: 'a', title: '读书', completedOn: null };
  await assert.rejects(saveDailyTask(db, { ...item, title: '  ' }));
  await assert.rejects(saveDailyTask(db, { ...item, completedOn: '2026-02-29' }));
  await saveDailyTask(db, item);
  await saveDailyTask(db, { ...item, title: '意外修改', completedOn: date });
  assert.equal((await readDailyTasks(db))[0].title, item.title);
});

test('收藏可以独立出现，也能和计划、总结共存，取消后恢复批注', async (t) => {
  const { db, close } = open();
  t.after(close);
  await initializeDatabase(db);
  await toggleFavorite(db, date);
  await writeFavoriteNote(db, date, '生日');
  assert.deepEqual(await readMarkers(db, date, date), { [date]: { favorite: true } });
  assert.deepEqual(await readEntries(db, 'day', date), emptyDrafts());
  await writeEntry(db, plan, summary);
  await writeEntry(db, review, summary);
  assert.deepEqual(await readMarkers(db, date, date), {
    [date]: { plan: true, review: true, favorite: true },
  });
  await toggleFavorite(db, date);
  assert.deepEqual(await readFavorites(db), []);
  await removeFavorite(db, date);
  assert.deepEqual(await readFavorites(db), []);
  assert.deepEqual(await readMarkers(db, date, date), { [date]: { plan: true, review: true } });
  await toggleFavorite(db, date);
  assert.equal((await readFavorites(db))[0].note, '生日');
  await removeFavorite(db, date);
  assert.deepEqual(await readFavorites(db), []);
});

test('收藏按日期排序，日历只查指定区间，拒绝不存在的日期', async (t) => {
  const { db, close } = open();
  t.after(close);
  await initializeDatabase(db);
  await assert.rejects(toggleFavorite(db, '2027-02-29'));
  await assert.rejects(writeFavoriteNote(db, '2028-02-30', '无效'));
  for (const key of ['2028-02-29', date, '2027-01-01']) await toggleFavorite(db, key);
  assert.deepEqual((await readFavorites(db)).map((row) => row.date), [date, '2027-01-01', '2028-02-29']);
  assert.deepEqual(await readMarkers(db, '2026-12-26', '2027-01-01'), {
    '2027-01-01': { favorite: true },
  });
});

test('SQLite 关闭后重新打开，同日两种内容、编辑结果与完成状态都能恢复', async () => {
  const temp = mkdtempDisposableSync(join(tmpdir(), 'rixu-test-'));
  const file = join(temp.path, 'schedule.db');
  const edited = { tasks: [{ ...task, done: true, title: '晚饭后散步' }], text: '带上围巾' };
  try {
    const first = open(file);
    try {
      await initializeDatabase(first.db);
      await writeEntry(first.db, plan, { tasks: [task], text: '' });
      await writeEntry(first.db, review, summary);
      await writeEntry(first.db, plan, edited);
    } finally { first.close(); }
    const second = open(file);
    try {
      await initializeDatabase(second.db);
      assert.deepEqual(await readEntries(second.db, 'day', date), { plan: edited, review: summary });
      assert.deepEqual(await readMarkers(second.db, date, date), { [date]: { plan: true, review: true } });
    } finally { second.close(); }
  } finally { temp.remove(); }
});

test('未编辑、空白任务、仅备注、清空单侧与清空全部的标记', async (t) => {
  const { db, close } = open();
  t.after(close);
  await initializeDatabase(db);
  assert.deepEqual(await readEntries(db, 'day', date), emptyDrafts());
  await writeEntry(db, plan, { tasks: [{ ...task, title: '   ' }], text: '\n' });
  assert.deepEqual(await readMarkers(db, date, date), {});
  await writeEntry(db, plan, { tasks: [], text: '提醒' });
  assert.deepEqual(await readMarkers(db, date, date), { [date]: { plan: true } });
  await writeEntry(db, review, summary);
  await writeEntry(db, plan, emptyDrafts().plan);
  assert.deepEqual(await readMarkers(db, date, date), { [date]: { review: true } });
  assert.deepEqual((await readEntries(db, 'day', date)).review, summary);
  await writeEntry(db, review, { tasks: [], text: '   ' });
  assert.deepEqual(await readMarkers(db, date, date), {});
});

test('仅查询可见网格内的日记录，包含跨月首尾并排除周期内容', async (t) => {
  const { db, close } = open();
  t.after(close);
  await initializeDatabase(db);
  for (const startDate of ['2026-11-29', '2026-11-30', '2027-01-03', '2027-01-04']) {
    await writeEntry(db, { ...review, startDate }, summary);
  }
  await writeEntry(db, { ...plan, scope: 'month', startDate: '2026-12-01' }, summary);
  await writeEntry(db, { ...plan, scope: 'week', startDate: '2026-12-21' }, summary);
  assert.deepEqual(await readMarkers(db, '2026-11-30', '2027-01-03'), {
    '2026-11-30': { review: true }, '2027-01-03': { review: true },
  });
});

test('无效日期、重复 ID、日总结中的任务不会入库', () => {
  assert.throws(() => toEntry({ ...plan, startDate: '2025-02-29' }, summary));
  assert.throws(() => toEntry({ ...plan, scope: 'week' }, summary));
  assert.throws(() => toEntry(plan, { tasks: [task, task], text: '' }));
  assert.throws(() => toEntry(review, { tasks: [task], text: '' }));
});

test('损坏的清单阻止编辑，避免被空草稿覆盖', async (t) => {
  const { db, close } = open();
  t.after(close);
  await initializeDatabase(db);
  await writeEntry(db, plan, { tasks: [task], text: '' });
  await db.runAsync("UPDATE entries SET tasks_json = 'broken'");
  await assert.rejects(() => readEntries(db, 'day', date));
  assert.deepEqual(await readMarkers(db, date, date), { [date]: { plan: true } });
});

test('同一天开始的日、周、月、年共八份内容，重开后均独立，清空单侧不会影响其他键', async () => {
  const temp = mkdtempDisposableSync(join(tmpdir(), 'rixu-period-'));
  const file = join(temp.path, 'schedule.db');
  const startDate = '2024-01-01'; // 周一，同时是月初和年初
  const scopes = ['day', 'week', 'month', 'year'] as const;
  try {
    const first = open(file);
    try {
      await initializeDatabase(first.db);
      for (const scope of scopes) {
        for (const mode of ['plan', 'review'] as const) {
          await writeEntry(first.db, { scope, startDate, mode }, {
            text: scope + mode,
            tasks: scope === 'day' && mode === 'review' ? [] : [{ ...task, done: mode === 'review' }],
          });
        }
      }
    } finally { first.close(); }
    const second = open(file);
    try {
      await initializeDatabase(second.db);
      for (const scope of scopes) {
        const pair = await readEntries(second.db, scope, startDate);
        assert.equal(pair.plan.text, scope + 'plan');
        assert.equal(pair.review.text, scope + 'review');
        assert.equal(pair.plan.tasks[0].done, false);
        if (scope !== 'day') assert.equal(pair.review.tasks[0].done, true);
      }
      await writeEntry(second.db, { scope: 'week', startDate, mode: 'review' }, emptyDrafts().review);
      const after = await readEntries(second.db, 'week', startDate);
      assert.deepEqual(after.review, emptyDrafts().review);
      assert.equal(after.plan.text, 'weekplan');
      assert.equal((await readEntries(second.db, 'month', startDate)).review.text, 'monthreview');
      assert.deepEqual(await readEntries(second.db, 'week', '2024-01-08'), emptyDrafts());
      assert.deepEqual(await readMarkers(second.db, startDate, startDate), {
        [startDate]: { plan: true, review: true },
      });
    } finally { second.close(); }
  } finally { temp.remove(); }
});
