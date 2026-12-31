import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('별도 설정 없이 카카오와 Google, 네이버 로그인을 제공한다', async () => {
  vi.stubEnv('VITE_FEATURE_SOCIAL_LOGIN', undefined);
  vi.stubEnv('VITE_FEATURE_GOOGLE_LOGIN', undefined);
  vi.stubEnv('VITE_FEATURE_NAVER_LOGIN', undefined);
  const { activeProviders } = await import('@/utils/auth/social');
  expect(activeProviders()).toEqual(['KAKAO', 'GOOGLE', 'NAVER']);
});

it('추가 로그인 수단을 개별적으로 끌 수 있다', async () => {
  vi.stubEnv('VITE_FEATURE_SOCIAL_LOGIN', 'true');
  vi.stubEnv('VITE_FEATURE_GOOGLE_LOGIN', 'true');
  vi.stubEnv('VITE_FEATURE_NAVER_LOGIN', 'false');
  const { activeProviders } = await import('@/utils/auth/social');
  expect(activeProviders()).toEqual(['KAKAO', 'GOOGLE']);
});
