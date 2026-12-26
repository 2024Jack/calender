import { useCallback, useEffect, useLayoutEffect, useRef, type ComponentRef } from 'react';
import { Platform, type LayoutChangeEvent, type View } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { cancelAnimation, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { clampPage, glide, landingPage } from '@/domain/monthMotion';

export function useMonthPager(index: number, onMove: (page: number) => void) {
  const viewport = useRef<ComponentRef<typeof View>>(null);
  const height = useSharedValue(0);
  const position = useSharedValue(index);
  const destination = useSharedValue(index);
  const origin = useSharedValue(index);
  const tracking = useSharedValue(false);
  const blockPress = useSharedValue(false);
  const displayed = useRef(index);
  const wheelEnd = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // 只有标题跳转、回到今天或跨月午夜才需要直接定位。正常翻月不把位移重置为零。
  const locate = useCallback((page: number) => {
    clearTimeout(wheelEnd.current);
    wheelEnd.current = undefined;
    cancelAnimation(position);
    tracking.set(false);
    destination.set(page);
    position.set(page);
    blockPress.set(false);
  }, [blockPress, destination, position, tracking]);

  useLayoutEffect(() => {
    displayed.current = index;
    if (!tracking.get() && position.get() === destination.get() && index !== destination.get()) {
      locate(index);
    }
  }, [index, destination, locate, position, tracking]);

  const commit = useCallback((page: number) => {
    if (displayed.current !== page && destination.get() === page) onMove(page);
  }, [destination, onMove]);

  const settle = useCallback((target: number, speed: number) => {
    'worklet';
    destination.set(target);
    const from = position.get();
    if (Math.abs(from - target) < 0.0001) {
      position.set(target);
      scheduleOnRN(commit, target);
      return;
    }
    position.set(withTiming(target, glide(from, target, speed), (finished) => {
      if (finished) scheduleOnRN(commit, target);
    }));
  }, [commit, destination, position]);

  // Android 每帧直接在 UI 线程改变连续的月份坐标。只有切换月份时才通知 React。
  const pan = usePanGesture({
    minDistance: 6,
    maxPointers: 1,
    onBegin: () => {
      'worklet';
      blockPress.set(position.get() !== destination.get());
    },
    onActivate: ({ translationX, translationY }) => {
      'worklet';
      blockPress.set(true);
      if (!height.get() || Math.abs(translationX) > Math.abs(translationY)) return;
      cancelAnimation(position);
      origin.set(position.get());
      tracking.set(true);
      // 连续滑动可以接管未结束的动画，接着当前像素位置走。
      if (destination.get() !== index) scheduleOnRN(commit, destination.get());
    },
    onUpdate: ({ translationY }) => {
      'worklet';
      if (!tracking.get()) return;
      const base = destination.get();
      const next = origin.get() - translationY / height.get();
      position.set(clampPage(Math.max(base - 1, Math.min(base + 1, next))));
    },
    onDeactivate: ({ canceled, translationY, velocityY, translationX }) => {
      'worklet';
      if (!tracking.get()) return;
      tracking.set(false);
      const base = destination.get();
      const vertical = Math.abs(translationY) > Math.abs(translationX);
      const page = canceled || !vertical ? base : landingPage(base, translationY, velocityY, height.get());
      settle(page, -velocityY / height.get());
    },
  });

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const element = viewport.current as unknown as HTMLElement;
    let accumulated = 0;
    let lastNotch = -Infinity;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX) || !height.get()) return;
      event.preventDefault();
      if (tracking.get()) return;
      const base = destination.get();
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height.get() : 1);
      const now = performance.now();
      // 鼠标一格翻一页，触控板的小增量则随手势滚动，停下时吸附到整月。
      if (Math.abs(pixels) >= 60 && !wheelEnd.current) {
        if (now - lastNotch < 110) return;
        lastNotch = now;
        if (base !== index) commit(base);
        settle(clampPage(base + Math.sign(pixels)), Math.sign(pixels) * 2.5);
        return;
      }
      if (now - lastNotch < 110) return;
      if (!wheelEnd.current) {
        cancelAnimation(position);
        accumulated = 0;
        origin.set(position.get());
      }
      accumulated += pixels;
      position.set(clampPage(Math.min(base + 1, Math.max(base - 1, origin.get() + accumulated / height.get()))));
      clearTimeout(wheelEnd.current);
      wheelEnd.current = setTimeout(() => {
        wheelEnd.current = undefined;
        if (!tracking.get()) settle(landingPage(base, -accumulated, 0, height.get()), 0);
      }, 80);
    }
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      element.removeEventListener('wheel', wheel);
      clearTimeout(wheelEnd.current);
      wheelEnd.current = undefined;
    };
  }, [index, commit, destination, height, origin, position, tracking, settle]);

  function onLayout(event: LayoutChangeEvent) {
    height.set(event.nativeEvent.layout.height);
  }
  const allowPress = useCallback(() => !blockPress.get() && !tracking.get(), [blockPress, tracking]);
  return { viewport, pan, position, height, onLayout, allowPress, locate };
}
