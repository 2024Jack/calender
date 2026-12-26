// 以 2000 年 1 月为坐标原点，一个单位等于一整页。
export const firstPage = (1 - 2000) * 12;
export const lastPage = (9999 - 2000) * 12 + 11;

export function pageOf(date: Date) {
  return (date.getFullYear() - 2000) * 12 + date.getMonth();
}

export function monthAt(page: number) {
  const date = new Date(2000, 0, 1);
  date.setMonth(page);
  return date;
}

export function clampPage(page: number) {
  'worklet';
  return Math.min(lastPage, Math.max(firstPage, page));
}

// 手指向上移动时 dy 为负。慢拖主要看距离，轻扫还考虑松手速度。
export function landingPage(base: number, dy: number, vy: number, height: number) {
  'worklet';
  const distance = Math.abs(dy);
  const threshold = Math.min(100, height * 0.18);
  if (distance < 12 || (distance < threshold && Math.abs(vy) < 570)) return base;
  if (dy * vy < 0 && Math.abs(vy) > 480 && distance < height * 0.5) return base;
  return clampPage(base - Math.sign(dy));
}

// 三次曲线接续手指的离开速度，最后以零速度停在整月位置。
export function glide(from: number, to: number, velocity: number) {
  'worklet';
  const travel = to - from;
  const forward = Math.max(0, velocity * Math.sign(travel));
  const duration = Math.round(Math.max(140, Math.min(345,
    150 + 245 * Math.sqrt(Math.abs(travel)) - 34 * forward)));
  const slope = Math.min(3, forward * duration / 1000 / Math.max(0.001, Math.abs(travel)));
  return {
    duration,
    easing: (t: number) => {
      'worklet';
      return t * t * (3 - 2 * t) + slope * t * (1 - t) * (1 - t);
    },
  };
}
