/** [공통 > 기능 플래그] 환경변수 값 해석 */
import { describe, expect, it } from 'vitest';

import { readFlag } from '@/constants/features';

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
