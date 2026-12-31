/** [설치 앱] 브라우저 설치와 실제 앱 실행 구분 */
import { afterEach, expect, it, vi } from 'vitest';

import { initInstall } from '@/stores/installStore';
import { trackEvent } from '@/utils/analytics/analytics';

vi.mock('@/constants/features', () => ({ FEATURES: { PWA: true } }));
vi.mock('@/utils/analytics/analytics', () => ({ trackEvent: vi.fn() }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.clearAllMocks();
});

it.each([
  [false, false, 0],
  [true, false, 1],
  [false, true, 1],
])('설치 모드 %s, iOS %s에서 실행과 장시간 복귀만 기록', (standalone, ios, opens) => {
  vi.useFakeTimers();
  const page = Object.assign(new EventTarget(), {
    hidden: true,
    querySelector: () => null,
    createElement: () => ({}),
    head: { append: vi.fn() },
  });
  vi.stubGlobal('document', page);
  vi.stubGlobal('window', { matchMedia: () => ({ matches: standalone }), addEventListener: vi.fn() });
  vi.stubGlobal('navigator', { standalone: ios });
  initInstall();
  expect(trackEvent).not.toHaveBeenCalled();
  const toggle = () => {
    page.hidden = !page.hidden;
    page.dispatchEvent(new Event('visibilitychange'));
  };
  toggle();
  toggle();
  vi.advanceTimersByTime(1000);
  toggle();
  expect(trackEvent).toHaveBeenCalledTimes(opens);
  toggle();
  vi.advanceTimersByTime(30 * 60_000);
  toggle();
  expect(trackEvent).toHaveBeenCalledTimes(opens * 2);
  if (opens) expect(trackEvent).toHaveBeenCalledWith('pwa_open');
});
