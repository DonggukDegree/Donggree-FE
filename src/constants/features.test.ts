/** [공통 > 기능 플래그] 환경변수 값 해석 */
import { describe, expect, it, vi } from 'vitest';

import { readFlag } from '@/constants/features';

describe('어워즈 페이지 제목과 조회 등록', () => {
  it.each(['true', 'false', undefined])('공개 설정 %s에서 공개한 경우에만 페이지를 등록한다', async (flag) => {
    vi.stubEnv('VITE_FEATURE_AWARDS', flag);
    vi.resetModules();
    try {
      const { PAGE_NAMES } = await import('@/constants/analytics');
      expect(PAGE_NAMES['/awards']).toBe(flag !== 'false' ? '2026 올해의 어워즈' : undefined);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

describe('readFlag', () => {
  it('true·false 문자열은 기본값보다 우선한다', () => {
    expect(readFlag('true', false)).toBe(true);
    expect(readFlag('false', true)).toBe(false);
  });

  it('값이 없거나 알 수 없는 값이면 기본값을 쓴다', () => {
    expect(readFlag(undefined, false)).toBe(false);
    expect(readFlag('', true)).toBe(true);
    expect(readFlag('1', false)).toBe(false);
    expect(readFlag('TRUE', false)).toBe(false);
  });
});
