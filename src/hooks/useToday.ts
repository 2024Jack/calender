import { addDays, startOfDay } from 'date-fns';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function useToday() {
  const [today, setToday] = useState(() => startOfDay(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      const midnight = startOfDay(now);
      setToday(midnight);
      // 按下一个本地午夜重算，兼容夏令时和从后台唤醒。
      const nextMidnight = addDays(midnight, 1);
      timer = setTimeout(refresh, nextMidnight.getTime() - now.getTime() + 50);
    }
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return today;
}
