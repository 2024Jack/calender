import { usePreventRemove } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import type { SaveStatus } from '@/data/saveQueue';

export function useSaveProtection(status: SaveStatus, save: () => Promise<boolean>) {
  const leaving = useRef(false);
  usePreventRemove(status !== 'clean', ({ repeat }) => {
    if (leaving.current) return;
    leaving.current = true;
    void save().then((saved) => {
      leaving.current = false;
      if (saved) repeat();
    });
  });

  useEffect(() => {
    const flush = () => { void save(); };
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') flush();
    });
    if (Platform.OS === 'web') window.addEventListener('pagehide', flush);
    return () => {
      sub.remove();
      if (Platform.OS === 'web') window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [save]);
}
