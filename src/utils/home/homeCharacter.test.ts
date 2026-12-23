import { describe, expect, it } from 'vitest';

import { getCharacterStage, getDayTime } from '@/utils/home/homeCharacter';

describe('새 홈 시간대와 성장 단계', () => {
  it.each([
    [5, 'night'],
    [6, 'morning'],
    [11, 'day'],
    [17, 'evening'],
    [21, 'night'],
  ])('%i시는 %s', (hour, time) => expect(getDayTime(hour)).toBe(time));

  it.each([
    [undefined, 1],
    [1, 1],
    [2, 2],
    [4, 3],
    [6, 4],
  ])('학생의 이수 학기 %s은 %i단계', (semesters, stage) => expect(getCharacterStage(semesters)).toBe(stage));
});
