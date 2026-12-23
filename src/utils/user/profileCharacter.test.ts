import { describe, expect, it } from 'vitest';

import { resolveProfileCharacter } from '@/utils/user/profileCharacter';

describe('프로필 캐릭터', () => {
  it('고르지 않으면 단계의 첫 캐릭터', () => {
    expect(resolveProfileCharacter(1, null)).toBe('SCHOOL');
    expect(resolveProfileCharacter(4, undefined)).toBe('GRADUATE');
  });

  it('지금 단계에서 고른 것만 쓰고, 단계가 오르면 새 단계의 첫 캐릭터', () => {
    expect(resolveProfileCharacter(1, 'MUSIC')).toBe('MUSIC');
    expect(resolveProfileCharacter(2, 'MUSIC')).toBe('LOVE');
  });
});
