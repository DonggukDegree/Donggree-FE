/** [홈 화면에 추가] 기기별 방법과 다시 보여 줄 시점 검증 */
import { expect, it } from 'vitest';

import { canShowInstallGuide, getExternalBrowserUrl, getInstallMethod } from '@/utils/pwa/installGuide';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; SM-S931N) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15';
const method = (userAgent: string, options = {}) =>
  getInstallMethod({ userAgent, maxTouchPoints: 0, isStandalone: false, hasPrompt: false, ...options });

it('바로 추가할 수 있으면 버튼, 아니면 기기별 방법', () => {
  expect(method(ANDROID, { hasPrompt: true })).toBe('prompt');
  expect(method(ANDROID)).toBe('android');
  expect(method(IPHONE)).toBe('ios');
  expect(method(MAC, { maxTouchPoints: 5 })).toBe('ios');
});

it('이미 홈 화면에서 열었거나 방법이 없는 PC에서는 안내하지 않음', () => {
  expect(method(ANDROID, { hasPrompt: true, isStandalone: true })).toBeNull();
  expect(method(MAC)).toBeNull();
});

it('앱 안의 브라우저는 다른 브라우저로 열도록 안내', () => {
  expect(method(`${IPHONE} KAKAOTALK 25.1.0`)).toBe('inApp');
  expect(method(`${ANDROID} Instagram 400.0`)).toBe('inApp');
  expect(getExternalBrowserUrl(`${IPHONE} KAKAOTALK`, 'https://donggree.site/')).toBe(
    'kakaotalk://web/openExternal?url=https%3A%2F%2Fdonggree.site%2F',
  );
  expect(getExternalBrowserUrl(`${ANDROID} Instagram`, 'https://donggree.site/')).toBe(
    'intent://donggree.site/#Intent;scheme=https;end',
  );
  expect(getExternalBrowserUrl(`${IPHONE} Instagram`, 'https://donggree.site/')).toBeNull();
});

it('저절로 뜨는 안내는 30일에 한 번', () => {
  const now = Date.UTC(2026, 11, 23);
  const daysAgo = (days: number) => String(now - days * 86_400_000);
  expect(canShowInstallGuide(null, now)).toBe(true);
  expect(canShowInstallGuide('broken', now)).toBe(true);
  expect(canShowInstallGuide(daysAgo(29), now)).toBe(false);
  expect(canShowInstallGuide(daysAgo(30), now)).toBe(true);
});
