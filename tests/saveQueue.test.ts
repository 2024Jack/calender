import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSaveQueue, type SaveStatus } from '../src/data/saveQueue.ts';
import type { EntryKey } from '../src/domain/entry.ts';

const key: EntryKey = { startDate: '2026-12-25', mode: 'plan', scope: 'day' };
const note = (text: string) => ({ tasks: [], text });

test('停笔 350 毫秒才写入最新版本，连续输入重置计时', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const writes: string[] = [];
  const queue = createSaveQueue(async (_, draft) => { writes.push(draft.text); }, () => {});
  queue.change(key, note('一'));
  t.mock.timers.tick(300);
  queue.change(key, note('一二'));
  t.mock.timers.tick(349);
  assert.deepEqual(writes, []);
  t.mock.timers.tick(1);
  assert.deepEqual(writes, ['一二']);
  assert.equal(await queue.flush(), true);
});

test('勾选立即写入，写入中的修改和返回请求等待最新快照', async () => {
  const gate = Promise.withResolvers<void>();
  const writes: string[] = [];
  const queue = createSaveQueue(async (_, draft) => {
    await gate.promise;
    writes.push(draft.text);
  }, () => {});
  queue.change(key, note('第一次'), true);
  queue.change(key, note('第二次'));
  queue.change(key, note('第三次'));
  const leaving = queue.flush();
  assert.equal(leaving, queue.flush());
  gate.resolve();
  assert.equal(await leaving, true);
  assert.deepEqual(writes, ['第一次', '第三次']);
});

test('同日不同模式和相邻日期都保留自己的键', async () => {
  const writes: string[] = [];
  const queue = createSaveQueue(async (identity, draft) => {
    writes.push([identity.startDate, identity.mode, draft.text].join('/'));
  }, () => {});
  queue.change(key, note('A'));
  queue.change({ ...key, mode: 'review' }, note('B'));
  queue.change({ ...key, startDate: '2026-12-26' }, note('C'));
  await queue.flush();
  assert.deepEqual(writes, ['2026-12-25/plan/A', '2026-12-25/review/B', '2026-12-26/plan/C']);
});

test('写入失败保留原草稿，点击重试可以恢复', async () => {
  const status: SaveStatus[] = [];
  let attempts = 0;
  let saved = '';
  const queue = createSaveQueue(async (_, draft) => {
    if (++attempts === 1) throw new Error('disk full');
    saved = draft.text;
  }, (state) => status.push(state));
  queue.change(key, note('保留原文'));
  assert.equal(await queue.flush(), false);
  assert.equal(status.at(-1), 'failed');
  assert.equal(await queue.flush(), true);
  assert.equal(saved, '保留原文');
  assert.equal(status.at(-1), 'clean');
});
