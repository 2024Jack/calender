import type { Draft, EntryKey } from '../domain/entry.ts';

export type SaveStatus = 'clean' | 'pending' | 'failed';
type Write = (key: EntryKey, draft: Draft) => Promise<void>;

// 每个写入函数捕获本次编辑的值。相同键只保留最新一份，不同键独立排队。
export function createWriteQueue(report: (status: SaveStatus) => void, delay = 350) {
  const pending = new Map<string, () => Promise<void>>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<boolean> | undefined;

  async function drain() {
    try {
      while (pending.size) {
        const [id, snapshot] = pending.entries().next().value!;
        await snapshot();
        // 写入期间可能又输入了文字。把更新的快照留给下一轮。
        if (pending.get(id) === snapshot) pending.delete(id);
      }
      report('clean');
      return true;
    } catch {
      report('failed');
      return false;
    }
  }

  function flush(): Promise<boolean> {
    clearTimeout(timer);
    if (running) return running;
    if (!pending.size) return Promise.resolve(true);
    running = drain().finally(() => { running = undefined; });
    return running;
  }

  function change(id: string, write: () => Promise<void>, immediate = false) {
    pending.set(id, write);
    report('pending');
    clearTimeout(timer);
    if (immediate) void flush();
    else timer = setTimeout(flush, delay);
  }
  return { change, flush };
}

export function createSaveQueue(write: Write, report: (status: SaveStatus) => void, delay = 350) {
  const queue = createWriteQueue(report, delay);
  function change(key: EntryKey, draft: Draft, immediate = false) {
    queue.change([key.scope, key.startDate, key.mode].join('/'), () => write(key, draft), immediate);
  }
  return { change, flush: queue.flush };
}
