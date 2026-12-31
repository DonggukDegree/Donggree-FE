/** [올해의 어워즈] 탭 전환과 화면 이탈에 따른 체류 구간 검증 */
import { afterEach, expect, it, vi } from 'vitest';

import { trackOncePerVisit } from '@/utils/analytics/analytics';
import { observeAwardTime } from '@/utils/awards/visibleTime';

vi.mock('@/utils/analytics/analytics', () => ({ trackOncePerVisit: vi.fn() }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('백그라운드 시간은 제외하고 화면 복귀 후 구간별로 한 번만 기록한다', () => {
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
  const doc = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal('document', doc);
  vi.stubGlobal('window', new EventTarget());
  const stop = observeAwardTime();
  vi.advanceTimersByTime(7000);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(120000);
  expect(trackOncePerVisit).not.toHaveBeenCalled();
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(3000);
  expect(trackOncePerVisit).toHaveBeenCalledWith('awards_visible_10s');
  window.dispatchEvent(new Event('pagehide'));
  vi.advanceTimersByTime(200000);
  expect(trackOncePerVisit).toHaveBeenCalledTimes(1);
  window.dispatchEvent(new Event('pageshow'));
  vi.advanceTimersByTime(170000);
  expect(vi.mocked(trackOncePerVisit).mock.calls.map(([name]) => name)).toEqual([
    'awards_visible_10s',
    'awards_visible_30s',
    'awards_visible_60s',
    'awards_visible_180s',
  ]);
  stop();
  const leave = observeAwardTime();
  leave();
  vi.advanceTimersByTime(60000);
  expect(trackOncePerVisit).toHaveBeenCalledTimes(4);
});
