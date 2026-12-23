import { describe, expect, it } from 'vitest';

import { getCharacterLines, getCharacterStage, getDayTime } from '@/utils/home/homeCharacter';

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
  ])('학생의 이수 학기 %s은 %i단계', (semesters, stage) => expect(getCharacterStage(true, semesters)).toBe(stage));

  it('학생이 아니면 다 자란 단계', () => expect(getCharacterStage(false, undefined)).toBe(4));

  it('성적표가 없으면 성적표 안내가 먼저 나옴', () => {
    const lines = getCharacterLines({ time: 'day', needsTranscript: true, hasOpenMystery: true });
    expect(lines[0]).toContain('성적표');
    expect(lines.at(-1)).toContain('오늘의 사건');
  });
});
