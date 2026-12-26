import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { readEntries, writeEntry } from '@/data/entries';
import { createSaveQueue, type SaveStatus } from '@/data/saveQueue';
import type { EntryDrafts, Draft, EntryKey } from '@/domain/entry';
import { useSaveProtection } from '@/hooks/useSaveProtection';

export type UpdateDraft = (update: (draft: Draft) => Draft, immediate?: boolean) => void;

// 外层按维度与起始日设置 React key。每次只加载该时间范围内的两份草稿。
export function useEntryEditor({ scope, startDate, mode }: EntryKey) {
  const db = useSQLiteContext();
  const [drafts, setDrafts] = useState<EntryDrafts | null>(null);
  const latest = useRef<EntryDrafts | null>(null);
  const [failedRead, setFailedRead] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<SaveStatus>('clean');
  const [queue] = useState(() =>
    createSaveQueue((identity, draft) => writeEntry(db, identity, draft), setStatus),
  );

  useEffect(() => {
    let active = true;
    readEntries(db, scope, startDate).then((result) => {
      if (!active) return;
      latest.current = result;
      setDrafts(result);
    }).catch(() => {
      if (active) setFailedRead(true);
    });
    return () => { active = false; };
  }, [db, scope, startDate, attempt]);

  useSaveProtection(status, queue.flush);

  const update: UpdateDraft = (modify, immediate) => {
    const current = latest.current;
    if (!current) return;
    const next = modify(current[mode]);
    if (next === current[mode]) return;
    latest.current = { ...current, [mode]: next };
    setDrafts(latest.current);
    queue.change({ scope, startDate, mode }, next, immediate);
  };

  async function flush() {
    Keyboard.dismiss();
    return queue.flush();
  }

  function retry() {
    if (failedRead) {
      setFailedRead(false);
      setAttempt((n) => n + 1);
    } else {
      void queue.flush();
    }
  }

  return { mode, scope, flush, draft: drafts?.[mode], update, status, failedRead, retry };
}
