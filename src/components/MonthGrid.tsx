import { memo, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { dayKey, dayLabel, monthWeeks } from '@/domain/dates';
import type { Markers } from '@/domain/entry';
import { lunarLabel } from '@/domain/lunar';
import { monthAt, pageOf } from '@/domain/monthMotion';
import { colors } from '@/theme';

type Interactions = {
  onSelect: (date: Date) => void;
  toggle: (key: string) => void;
  allowPress: () => boolean;
};

type Props = Interactions & {
  page: number;
  active: boolean;
  position: SharedValue<number>;
  height: SharedValue<number>;
  todayScale: SharedValue<number>;
  today: string;
  target?: string;
  markers: Markers;
  short: boolean;
  tiny: boolean;
};

function buildWeeks(page: number) {
  return monthWeeks(monthAt(page)).map((week) => week.map((date) => ({
    date, key: dayKey(date), label: dayLabel(date), lunar: lunarLabel(date), inMonth: pageOf(date) === page,
  })));
}

type DayProps = Interactions & {
  item: ReturnType<typeof buildWeeks>[number][number];
  selected: boolean;
  todayScale?: SharedValue<number>;
  marks?: Markers[string];
  short: boolean;
  tiny: boolean;
};

function Today({ scale, children }: { scale: SharedValue<number>; children: React.ReactNode }) {
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return <Animated.View style={pulse}>{children}</Animated.View>;
}

const Day = memo(function Day({
  item, todayScale, selected, marks, allowPress, toggle, onSelect, short, tiny,
}: DayProps) {
  const longPressed = useRef(false);
  const { date, inMonth, lunar, key } = item;
  if (date.getFullYear() < 1 || date.getFullYear() > 9999) return <View style={styles.cell} />;
  const label = item.label + (todayScale ? '，今天' : '') +
    (marks?.plan ? '，有计划' : '') + (marks?.review ? '，有总结' : '') +
    (marks?.favorite ? '，已收藏' : '');
  const number = (
    <View style={[styles.disc, short && styles.smallDisc, tiny && styles.tinyDisc,
      selected && styles.selected, todayScale && styles.today]}>
      <Text maxFontSizeMultiplier={short ? 1.1 : 1.35} style={[styles.number,
        short && styles.smallNumber, !inMonth && styles.adjacent, todayScale && styles.active]}>
        {date.getDate()}
      </Text>
    </View>
  );
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} aria-selected={selected}
      accessibilityHint={(lunar ? '农历' + lunar + '，' : '') + (marks?.favorite ? '长按取消收藏' : '长按收藏日期')}
      delayLongPress={450}
      onPressIn={() => { longPressed.current = false; }}
      onLongPress={() => {
        if (!allowPress()) return;
        longPressed.current = true;
        toggle(key);
      }}
      onPress={() => {
        if (!longPressed.current && allowPress()) onSelect(date);
      }}
      style={({ pressed }) => [styles.cell, pressed && styles.dim]}>
      {todayScale ? <Today scale={todayScale}>{number}</Today> : number}
      <Text numberOfLines={1} maxFontSizeMultiplier={short ? 1 : 1.12}
        style={[styles.lunar, short && styles.smallLunar, lunar.endsWith('月') && styles.monthName,
          !inMonth && styles.outsideLunar]}>
        {lunar}
      </Text>
      <View style={[styles.marks, short && styles.smallMarks]}>
        {marks?.plan && <View style={[symbols.dot, symbols.plan]} />}
        {marks?.review && <View style={[symbols.dot, symbols.review]} />}
        {marks?.favorite && <View style={symbols.diamond} />}
      </View>
    </Pressable>
  );
});

// 每个自然月拥有固定的 key 和坐标。翻月时只增删远端的一页，屏幕上的日期格保持挂载。
export const MonthGrid = memo(function MonthGrid({
  page, active, position, height, short, tiny, today, target, todayScale, markers,
  allowPress, onSelect, toggle,
}: Props) {
  const weeks = useMemo(() => buildWeeks(page), [page]);
  const motion = useAnimatedStyle(() => ({
    transform: [{ translateY: (page - position.get()) * (height.get() || 3000) }],
  }));
  return (
    <Animated.View accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      aria-hidden={!active} pointerEvents={active ? 'auto' : 'none'}
      style={[styles.grid, short && styles.shortGrid, motion]}>
      {weeks.map((week) => (
        <View key={week[0].key} style={styles.row}>
          {week.map((item) => (
            <Day key={item.key} item={item} marks={markers[item.key]}
              selected={item.key === target} todayScale={item.key === today ? todayScale : undefined}
              short={short} tiny={tiny} allowPress={allowPress} toggle={toggle} onSelect={onSelect} />
          ))}
        </View>
      ))}
    </Animated.View>
  );
});

export const symbols = StyleSheet.create({
  dot: { width: 7, height: 7, borderRadius: 4 },
  plan: { backgroundColor: colors.plan },
  review: { borderColor: colors.review, borderWidth: 1.5 },
  diamond: { width: 7, height: 7, borderRadius: 1.4, backgroundColor: colors.favorite, transform: [{ rotate: '45deg' }] },
});

const styles = StyleSheet.create({
  grid: { ...StyleSheet.absoluteFill, paddingVertical: 5 },
  shortGrid: { paddingVertical: 0 },
  row: { flex: 1, flexDirection: 'row' },
  cell: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  marks: { height: 13, gap: 4, flexDirection: 'row', alignItems: 'center', paddingTop: 3 },
  smallMarks: { height: 9, paddingTop: 1 },
  disc: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  smallDisc: { width: 28, height: 28 },
  tinyDisc: { width: 23, height: 23 },
  number: { color: colors.ink, fontSize: 18, fontVariant: ['tabular-nums'], includeFontPadding: false },
  smallNumber: { fontSize: 16 },
  lunar: { fontSize: 11, lineHeight: 16, color: '#81827B', includeFontPadding: false },
  smallLunar: { fontSize: 10, lineHeight: 13 },
  monthName: { color: colors.favorite, fontWeight: '500' },
  adjacent: { color: colors.adjacent },
  outsideLunar: { color: '#B5B6AE' },
  selected: { backgroundColor: colors.favoriteTint },
  today: { backgroundColor: colors.today },
  active: { color: colors.white, fontWeight: '600' },
  dim: { opacity: 0.6 },
});
