import { endOfISOWeek, endOfMonth, format, startOfISOWeek } from 'date-fns';
import { usePreventRemove } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { DateJump } from '@/components/DateJump';
import { FavoriteIcon } from '@/components/FavoriteIcon';
import { MonthGrid, symbols } from '@/components/MonthGrid';
import { PullHandle } from '@/components/PullHandle';
import { dayKey, markerBounds, weekdays } from '@/domain/dates';
import { firstPage, lastPage, monthAt, pageOf } from '@/domain/monthMotion';
import { useDayMarkers } from '@/hooks/useDayMarkers';
import { useMonthPager } from '@/hooks/useMonthPager';
import { colors, layout } from '@/theme';

type Props = {
  month: Date;
  target: Date | null;
  today: Date;
  onMove: (page: number) => void;
  onLocate: (date: Date | null) => void;
  onDaily: () => void;
  onFavorites: () => void;
  onPeriod: () => void;
  onSelect: (date: Date) => void;
};

export function MonthCalendar({ month, target, today, onMove, onLocate, onDaily, onFavorites, onPeriod, onSelect }: Props) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = (width - insets.left - insets.right) / fontScale < 374;
  const short = height - insets.top - insets.bottom < 650;
  const [choosing, setChoosing] = useState(false);
  usePreventRemove(choosing, () => setChoosing(false));
  const index = pageOf(month);
  const bounds = useMemo(() => markerBounds(
    startOfISOWeek(monthAt(index - 1)), endOfISOWeek(endOfMonth(monthAt(index + 1))),
  ), [index]);
  const { markers, failed, failedToggle, toggle, retry } = useDayMarkers(...bounds);
  const title = format(month, 'yyyy年M月');
  const { viewport, pan, position, height: pageHeight, onLayout, allowPress, locate } = useMonthPager(index, onMove);
  const todayScale = useSharedValue(1);
  const todayKey = dayKey(today);
  const targetKey = target ? dayKey(target) : undefined;
  const tiny = height - insets.top - insets.bottom < 480;
  const todayTouch = useRef<{ x: number; y: number } | null>(null);

  function goToday() {
    todayTouch.current = null;
    locate(pageOf(today));
    onLocate(null);
    todayScale.set(withSequence(withTiming(1.12, { duration: 130 }), withTiming(1)));
  }

  return (
    <>
      <View style={styles.content}>
        <View style={[styles.header, compact && styles.compactHeader, short && styles.shortHeader]}>
          <Pressable accessibilityRole="button" accessibilityLabel={title + '，跳转日期'}
            onPress={() => setChoosing(true)}
            style={({ pressed }) => [styles.titleButton, pressed && styles.dim]}>
            <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.25}
              style={[styles.heading, compact && styles.compactTitle]}>{title}</Text>
            <View style={styles.chevron} />
          </Pressable>
          <View style={[styles.actions, compact && styles.tight]}>
            <Pressable accessibilityRole="button" accessibilityLabel="每日清单" onPress={onDaily}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
              <Svg width={24} height={24} viewBox="0 0 24 24">
                <Path d="M2.8 6.3l1.9 1.9L8 4.6M11.5 6.5H21M2.8 12.3l1.9 1.9L8 10.6M11.5 12.5H21M4.7 18.5h.1M11.5 18.5H21"
                  fill="none" stroke={colors.ink} strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="收藏日期" onPress={onFavorites}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
              <FavoriteIcon />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="回到今天" onPress={goToday}
              onPointerDown={({ nativeEvent: e }) => {
                if (Platform.OS === 'web' && e.pointerType === 'touch') {
                  todayTouch.current = { x: e.clientX, y: e.clientY };
                }
              }}
              onPointerUp={({ nativeEvent: e }) => {
                // 浏览器可能吞掉快速滑动后紧接的第一次 click。仅为同一位置的轻触补一次响应。
                const start = todayTouch.current;
                if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) return;
                requestAnimationFrame(() => {
                  if (todayTouch.current === start) goToday();
                });
              }}
              onPointerCancel={() => { todayTouch.current = null; }}
              style={({ pressed }) => [styles.todayButton, pressed && styles.dim]}>
              <Text style={[styles.todayLabel, compact && styles.smallToday]} maxFontSizeMultiplier={1.25}>今天</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.weekdays}>
          {weekdays.map((name) => (
            <Text key={name} style={styles.weekday}>{name}</Text>
          ))}
        </View>
        <GestureDetector gesture={pan} touchAction="none">
          <View ref={viewport} collapsable={false} style={styles.viewport} onLayout={onLayout}>
            {[index - 1, index, index + 1].map((page) => page >= firstPage && page <= lastPage && (
              <MonthGrid key={page} page={page} active={page === index}
                height={pageHeight} position={position} short={short} tiny={tiny}
                today={todayKey} todayScale={todayScale} target={targetKey}
                markers={markers} onSelect={onSelect} toggle={toggle} allowPress={allowPress} />
            ))}
          </View>
        </GestureDetector>
        {(failed || failedToggle) && (
          <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
            <Text style={styles.keyText}>
              {failedToggle ? '收藏更新失败' : '标记加载失败'}，点击重试
            </Text>
          </Pressable>
        )}
      </View>
      <PullHandle direction="up" onTrigger={onPeriod}>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[symbols.dot, symbols.plan]} />
            <Text style={styles.keyText}>计划</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[symbols.dot, symbols.review]} />
            <Text style={styles.keyText}>总结</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={symbols.diamond} />
            <Text style={styles.keyText}>收藏</Text>
          </View>
        </View>
      </PullHandle>
      {choosing && (
        <DateJump initial={month} onClose={() => setChoosing(false)}
          onJump={(date) => { locate(pageOf(date)); onLocate(date); setChoosing(false); }} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: 12 },
  header: {
    paddingLeft: 10, paddingRight: 6, paddingTop: 28, paddingBottom: 30,
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
  },
  compactHeader: { paddingLeft: 2, paddingRight: 0, paddingBottom: 20 },
  shortHeader: { paddingTop: 10, paddingBottom: 14 },
  titleButton: { flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: layout.tapSize },
  heading: { color: colors.ink, fontSize: 26, fontWeight: '600', letterSpacing: -0.6 },
  compactTitle: { fontSize: 21 },
  chevron: {
    width: 9, height: 9, borderBottomWidth: 1.7, borderRightWidth: 1.7, marginBottom: 3,
    borderColor: colors.quiet, transform: [{ rotate: '45deg' }],
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tight: { gap: 0 },
  smallToday: { paddingHorizontal: 9 },
  iconButton: { width: layout.tapSize, height: layout.tapSize, justifyContent: 'center', alignItems: 'center' },
  todayButton: { minHeight: layout.tapSize, justifyContent: 'center' },
  todayLabel: {
    fontSize: 14, color: colors.ink, borderWidth: 1, borderColor: colors.rule,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, textAlign: 'center',
  },
  weekdays: {
    flexDirection: 'row', borderBottomColor: colors.rule,
    borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 16,
  },
  weekday: { flex: 1, color: colors.quiet, textAlign: 'center', fontSize: 13 },
  viewport: { flex: 1, overflow: 'hidden' },
  retry: { minHeight: layout.tapSize, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.pressed, borderRadius: 24 },
  dim: { opacity: 0.55 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 26 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  keyText: { fontSize: 13, color: colors.quiet },
});
