import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { MonthCalendar } from '@/components/MonthCalendar';
import { Screen } from '@/components/Screen';
import { dayKey } from '@/domain/dates';
import { monthAt } from '@/domain/monthMotion';
import { openPeriod, periodParams } from '@/domain/periods';
import { useToday } from '@/hooks/useToday';

export default function CalendarPage() {
  const router = useRouter();
  const today = useToday();
  // null 表示跟随今天。手动翻过月份后，返回月历仍保留原位置。
  const [browsing, setBrowsing] = useState<Date | null>(null);
  const [target, setTarget] = useState<Date | null>(null);

  function locate(date: Date | null) {
    setTarget(date);
    setBrowsing(date);
  }

  const moveMonth = useCallback((page: number) => {
    setTarget(null);
    setBrowsing(monthAt(page));
  }, []);

  const selectDay = useCallback((date: Date) => {
    router.navigate({ pathname: '/day/[date]', params: { date: dayKey(date) } });
  }, [router]);

  return (
    <Screen>
      <MonthCalendar
        month={browsing ?? today}
        target={target}
        today={today}
        onMove={moveMonth}
        onLocate={locate}
        onDaily={() => router.navigate('/daily')}
        onFavorites={() => router.navigate('/favorites')}
        onPeriod={() => router.navigate({
          pathname: '/period', params: periodParams(openPeriod(browsing ?? today, today)),
        })}
        onSelect={selectDay}
      />
    </Screen>
  );
}
