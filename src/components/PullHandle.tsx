import { useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { layout } from '@/theme';

type Props = {
  direction: 'up' | 'down';
  onTrigger: () => void;
  children?: ReactNode;
};

// 只在独立的拉手区域识别手势，保留清单和正文的原生滚动。
export function PullHandle({ direction, onTrigger, children }: Props) {
  const up = direction === 'up';
  const dragged = useRef(false);
  const distance = useSharedValue(0);
  const movement = useAnimatedStyle(() => ({
    transform: [{ translateY: distance.get() }],
  }));
  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 9,
    maxPointers: 1,
    onBegin: () => { dragged.current = false; },
    onActivate: () => { dragged.current = true; },
    onUpdate: ({ translationY }) => {
      const delta = up ? -translationY : translationY;
      distance.set((up ? -1 : 1) * Math.min(14, Math.max(0, delta * 0.24)));
    },
    onDeactivate: ({ canceled, translationX, translationY }) => {
      const delta = up ? -translationY : translationY;
      if (!canceled && delta >= 48 && delta > Math.abs(translationX) * 1.5) onTrigger();
    },
    onFinalize: () => { distance.set(withTiming(0, { duration: layout.fadeMs })); },
  });

  return (
    <GestureDetector gesture={pan} touchAction="none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={up ? '打开周期计划与总结' : '收起周期页面'}
        accessibilityHint={up ? '上拉或点击进入' : '下拉或点击返回日历'}
        onPress={() => {
          if (!dragged.current) onTrigger();
          dragged.current = false;
        }}
        style={[styles.zone, up && styles.bottom]}>
        <Animated.View pointerEvents="none" style={[styles.inner, movement]}>
          {children}
          <View style={styles.line} />
        </Animated.View>
      </Pressable>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  zone: { minHeight: layout.tapSize, justifyContent: 'center' },
  bottom: { minHeight: 64, paddingBottom: 6 },
  inner: { alignItems: 'center', justifyContent: 'center', gap: 15 },
  line: { backgroundColor: '#C8C8C1', height: 4, width: 40, borderRadius: 2 },
});
