/** [졸업 판정 > 리포트] 달성률 표시값 검증 */
import { expect, it } from 'vitest';

import { toPercent } from '@/utils/report/percent';

it('달성률을 0~100 정수로 맞춤', () => {
  expect(toPercent(99.4)).toBe(99);
  expect(toPercent(99.5)).toBe(100);
  expect(toPercent(120)).toBe(100);
  expect(toPercent(-1)).toBe(0);
});
