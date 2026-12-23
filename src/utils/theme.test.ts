import { describe, expect, it } from 'vitest';

import { resolveTheme } from '@/utils/theme';

describe('화면 모드 고르기', () => {
  it('시스템 설정은 기기 값을 따름', () => {
    expect(resolveTheme('system', true, '/')).toBe('dark');
    expect(resolveTheme('system', false, '/')).toBe('light');
  });
  it('직접 고른 값은 기기 값보다 우선함', () => {
    expect(resolveTheme('light', true, '/')).toBe('light');
    expect(resolveTheme('dark', false, '/clubs')).toBe('dark');
  });
  it('관리자 화면과 정각원의 비밀은 항상 라이트', () => {
    expect(resolveTheme('dark', true, '/admin/faqs')).toBe('light');
    expect(resolveTheme('dark', true, '/mystery')).toBe('light');
  });
});
