/** [동아리] 상세 사진 옆으로 밀기 계산 검사 */
import { describe, expect, it } from 'vitest';

import { getSwipedIndex, getSwipeOffset } from '@/utils/club/clubPhotoSwipe';

describe('getSwipedIndex', () => {
  it('왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전 사진이다', () => {
    expect(getSwipedIndex(0, 3, -40)).toBe(1);
    expect(getSwipedIndex(2, 3, 40)).toBe(1);
  });

  it('조금만 밀면 그대로 둔다', () => {
    expect(getSwipedIndex(1, 3, -39)).toBe(1);
    expect(getSwipedIndex(1, 3, 39)).toBe(1);
  });

  it('첫 장과 마지막 장에서는 더 넘어가지 않는다', () => {
    expect(getSwipedIndex(0, 3, 200)).toBe(0);
    expect(getSwipedIndex(2, 3, -200)).toBe(2);
  });
});

describe('getSwipeOffset', () => {
  it('손가락을 그대로 따라가고, 끝에서는 조금만 따라간다', () => {
    expect(getSwipeOffset(1, 3, -100)).toBe(-100);
    expect(getSwipeOffset(0, 3, 100)).toBe(30);
    expect(getSwipeOffset(2, 3, -100)).toBe(-30);
  });
});
