/** [홈 > 첫 HTML] 먼저 보인 홈 첫 화면을 실제 화면이 이어받는 경계 확인 */
import { afterEach, expect, it, vi } from 'vitest';

import { finishHomeShell, readHomeShellElapsed } from '@/utils/home/homeShell';

const stubPage = (currentTime: number | null, startClicked = false) => {
  vi.stubGlobal('window', { __homeShell: { startClicked } });
  vi.stubGlobal('localStorage', { setItem: vi.fn() });
  vi.stubGlobal('document', {
    querySelector: () => ({ getAnimations: () => (currentTime === null ? [] : [{ currentTime }]) }),
    getElementById: () => null,
    fonts: { ready: Promise.resolve() },
  });
};
afterEach(() => vi.unstubAllGlobals());

it('첫 HTML 화면이 있을 때만 효과가 진행된 시간을 읽음', () => {
  expect(readHomeShellElapsed()).toBe(0);
  stubPage(640.4);
  expect(readHomeShellElapsed()).toBe(640);
  stubPage(null);
  expect(readHomeShellElapsed()).toBe(0);
});

it('미리 누른 시작 버튼은 한 번만 알리고, 홈에 다시 와도 이어받기를 되풀이하지 않음', () => {
  stubPage(100, true);
  expect(finishHomeShell()).toBe(true);
  expect(finishHomeShell()).toBe(false);
  expect(readHomeShellElapsed()).toBe(0);
});
