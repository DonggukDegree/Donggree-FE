import { expect, it } from 'vitest';

import { getSwipeStep } from '@/utils/nav/studySwipe';

it('왼쪽으로 밀면 다음 탭, 오른쪽으로 밀면 이전 탭', () => {
  expect(getSwipeStep(-120, 10)).toBe(1);
  expect(getSwipeStep(120, -10)).toBe(-1);
});

it('짧게 밀거나 위아래 스크롤에 가까우면 그대로', () => {
  expect(getSwipeStep(-40, 0)).toBe(0);
  expect(getSwipeStep(-100, 90)).toBe(0);
});
