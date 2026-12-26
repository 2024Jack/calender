import { useIsFocused } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import { readMarkers } from '@/data/entries';
import { toggleFavorite } from '@/data/favorites';
import type { Markers } from '@/domain/entry';

export function useDayMarkers(first: string, last: string) {
  const db = useSQLiteContext();
  const focused = useIsFocused();
  const [markers, setMarkers] = useState<Markers>({});
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [failedToggle, setFailedToggle] = useState<string | null>(null);

  useEffect(() => {
    if (!focused) return;
    let active = true;
    readMarkers(db, first, last).then((next) => {
      if (!active) return;
      setMarkers(next);
      setFailed(false);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [db, first, last, attempt, focused]);

  const toggle = useCallback(async (date: string) => {
    try {
      await toggleFavorite(db, date);
      setFailedToggle(null);
      setAttempt((n) => n + 1);
    } catch {
      setFailedToggle(date);
    }
  }, [db]);

  const retry = () => failedToggle ? toggle(failedToggle) : setAttempt((n) => n + 1);
  return { markers, failed, failedToggle, toggle, retry };
}
