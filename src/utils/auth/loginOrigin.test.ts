/** [로그인] 로그인 출처·돌아갈 주소 저장과 안전한 경로만 허용 검사 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clearLoginOrigin,
  isSafeReturnPath,
  markLoginOrigin,
  readLoginOrigin,
  readLoginReturnPath,
} from '@/utils/auth/loginOrigin';

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('로그인 출처', () => {
  it('만다라트 작성 후 로그인하면 초안 복귀 주소만 남긴다', () => {
    markLoginOrigin('mandalart', '/mandalart?resume=1');
    expect(readLoginOrigin()).toBe('mandalart');
    expect(readLoginReturnPath()).toBe('/mandalart?resume=1');
  });
  it('동글맵 유도는 출처와 보던 장소 주소를 남기고 지우면 사라짐', () => {
    markLoginOrigin('map', '/map/places/12');
    expect(readLoginOrigin()).toBe('map');
    expect(readLoginReturnPath()).toBe('/map/places/12');
    clearLoginOrigin();
    expect(readLoginOrigin()).toBeUndefined();
    expect(readLoginReturnPath()).toBeUndefined();
  });

  it('게임 출처는 돌아갈 주소 없이 기존대로', () => {
    markLoginOrigin('fence');
    expect(readLoginOrigin()).toBe('fence');
    expect(readLoginReturnPath()).toBeUndefined();
  });

  it('30분이 지나면 무시', () => {
    vi.useFakeTimers();
    markLoginOrigin('map', '/map');
    vi.advanceTimersByTime(30 * 60 * 1000 + 1);
    expect(readLoginReturnPath()).toBeUndefined();
  });

  it('같은 사이트 경로만 돌아갈 곳으로 인정', () => {
    expect(isSafeReturnPath('/map')).toBe(true);
    expect(isSafeReturnPath('/map/places/3')).toBe(true);
    [
      '//evil.example',
      '/\\evil.example',
      'https://evil.example',
      'map',
      '/login',
      '/login/callback',
      '/a b',
      null,
    ].forEach((value) => expect(isSafeReturnPath(value)).toBe(false));
    markLoginOrigin('map', '//evil.example');
    expect(readLoginReturnPath()).toBeUndefined();
  });
});
