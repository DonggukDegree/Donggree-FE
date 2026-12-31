/** [로그인] 기능 플래그와 최근 로그인, 인증 경로 검증 */
import { afterEach, expect, it, vi } from 'vitest';

import { activeProviders, authUrl, forgetLogin, lastLogin, methodFor, rememberLogin } from '@/utils/auth/social';

const flags = vi.hoisted(() => ({ SOCIAL_LOGIN: false, GOOGLE_LOGIN: true, NAVER_LOGIN: true }));
vi.mock('@/constants/features', () => ({ FEATURES: flags }));
afterEach(() => {
  flags.SOCIAL_LOGIN = false;
  vi.unstubAllGlobals();
});
it('추가 로그인 비활성화 시 카카오만 보이며 켜진 수단만 추가한다', () => {
  expect(activeProviders()).toEqual(['KAKAO']);
  flags.SOCIAL_LOGIN = true;
  expect(activeProviders()).toEqual(['KAKAO', 'GOOGLE', 'NAVER']);
  expect(authUrl('GOOGLE')).toMatch(/authorization\/google$/);
  expect(authUrl('NAVER', true)).toMatch(/authorization\/naver\?social=1$/);
  expect(methodFor('unexpected')).toBe('kakao');
});
it('연결 해제한 로그인 수단만 최근 표시에서 지운다', () => {
  const store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  });
  rememberLogin('google');
  forgetLogin('NAVER');
  expect(lastLogin()).toBe('google');
  forgetLogin('GOOGLE');
  expect(lastLogin()).toBeNull();
});
it('저장소를 막아도 로그인할 수 있다', () => {
  vi.stubGlobal('localStorage', undefined);
  rememberLogin('naver');
  expect(lastLogin()).toBeNull();
});
