import { describe, expect, it } from 'vitest';

import { formatGpa, getGradeTone } from '@/utils/report/gradeTone';

describe('getGradeTone', () => {
  it.each([
    ['A+', 'blue'],
    ['A0', 'blue'],
    ['B+', 'orange'],
    ['B0', 'orange'],
    ['C+', 'yellow'],
    ['C0', 'yellow'],
    ['D+', 'brown'],
    ['D0', 'brown'],
    ['F', 'gray'],
    ['NP', 'gray'],
    ['P', 'green'],
  ])('%s 등급은 %s 칩으로 표시한다', (grade, tone) => {
    expect(getGradeTone(grade)).toBe(tone);
  });
});

describe('formatGpa', () => {
  it('평점을 소수 둘째 자리까지 맞춰 보여 준다', () => {
    expect(formatGpa(4.13)).toBe('4.13');
    expect(formatGpa(4)).toBe('4.00');
  });

  it('계산할 학점이 없거나 값이 없으면 대시로 보여 준다', () => {
    expect(formatGpa(null)).toBe('-');
    expect(formatGpa(undefined)).toBe('-');
  });
});
