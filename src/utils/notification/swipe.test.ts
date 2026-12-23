/** [알림] 밀어서 지우기 판단 검증 */
import { expect, it } from 'vitest';

import { resolveSwipe } from '@/utils/notification/swipe';

it('절반 넘게 밀면 삭제, 조금 밀면 버튼 표시, 살짝 밀거나 반대로 밀면 닫음', () => {
  expect(resolveSwipe(-200, 360)).toBe('delete');
  expect(resolveSwipe(-180, 360)).toBe('open');
  expect(resolveSwipe(-43, 360)).toBe('open');
  expect(resolveSwipe(-20, 360)).toBe('closed');
  expect(resolveSwipe(60, 360)).toBe('closed');
  expect(resolveSwipe(-60, 0)).toBe('open');
});
