/** [올해의 어워즈] GA 기본 참여 시간과 함께 구간별 잔존율을 본다. 숨겨진 탭과 뒤로 가기 캐시에서는 멈춘다. */
import { trackOncePerVisit } from '@/utils/analytics/analytics';

const milestones = [10, 30, 60, 180] as const;

export function observeAwardTime() {
  let elapsed = 0;
  let start: number | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let index = 0;

  function pause() {
    clearTimeout(timer);
    if (start !== undefined) elapsed += performance.now() - start;
    start = undefined;
  }
  function resume() {
    if (document.hidden || start !== undefined) return;
    const seconds = milestones[index];
    if (!seconds) return;
    start = performance.now();
    timer = setTimeout(
      () => {
        pause();
        if (document.hidden) return;
        trackOncePerVisit(`awards_visible_${seconds}s`);
        index++;
        resume();
      },
      Math.max(0, seconds * 1000 - elapsed),
    );
  }
  function sync() {
    if (document.hidden) pause();
    else resume();
  }
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);
  resume();
  return () => {
    pause();
    document.removeEventListener('visibilitychange', sync);
    window.removeEventListener('pagehide', pause);
    window.removeEventListener('pageshow', resume);
  };
}
