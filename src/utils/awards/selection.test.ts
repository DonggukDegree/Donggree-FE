/** [올해의 어워즈] 기본 부문과 교체 시 사진 위치 보존 */
import { describe, expect, it } from 'vitest';

import lettering from '@/assets/awards/lettering.json';
import { AWARD_GROUPS, DEFAULT_AWARDS, photoPosition, POSTER } from '@/constants/awards';
import type { TAwardPhoto } from '@/types/awards/TAwards';
import { badgeNames } from '@/utils/awards/poster';
import { clearAwards, toggleAward } from '@/utils/awards/selection';

describe('사진 여섯 장의 연말 시상식', () => {
  const slots = DEFAULT_AWARDS.map((name) => ({ name, photo: {} as TAwardPhoto }));
  it('왼쪽 위부터 두 열에 세 줄로 배치한다', () => {
    expect(DEFAULT_AWARDS).toEqual(['음식', '소비', '만남', '노래', '사건', '감정']);
    expect(POSTER.width / POSTER.height).toBe(9 / 16);
    expect(POSTER.photoWidth / POSTER.photoHeight).toBe(4 / 3);
    for (let i = 0; i < 6; i++) {
      const { x, y } = photoPosition(i);
      expect(x + POSTER.photoWidth).toBeLessThanOrEqual(POSTER.width);
      expect(y + POSTER.photoHeight).toBeLessThanOrEqual(POSTER.height);
      if (i % 2 === 1) {
        expect(x).toBeGreaterThanOrEqual(photoPosition(i - 1).x + POSTER.photoWidth);
        expect(y).toBe(photoPosition(i - 1).y);
      }
      if (i >= 2) expect(y).toBeGreaterThanOrEqual(photoPosition(i - 2).y + POSTER.photoHeight);
    }
  });
  it('모든 부문을 한 번씩만 제공한다', () => {
    const all = AWARD_GROUPS.flatMap((group) => group.items);
    expect(new Set(all).size).toBe(all.length);
    expect([...badgeNames].sort()).toEqual([...all].sort());
    expect(Object.keys(lettering)).toEqual(
      expect.arrayContaining([...all, ...AWARD_GROUPS.map(({ label }) => label + 'Bold')]),
    );
    expect(all).toEqual(expect.arrayContaining(DEFAULT_AWARDS));
  });
  it('기본 여섯 부문 뒤의 여행, 장소, 사람은 처음엔 선택되지 않는다', () => {
    const groups = Object.fromEntries(AWARD_GROUPS.map(({ label, items }) => [label, items]));
    expect(Object.keys(groups)).toEqual(['일상', '문화', '팬', '감정', '학교', '직장']);
    expect(groups['일상']).toEqual([...DEFAULT_AWARDS, '여행', '장소', '사람']);
    expect(groups['문화']).toContain('구독');
    expect(groups['팬']?.slice(0, 2)).toEqual(['최애', '차애']);
    expect(groups['감정']).toEqual(expect.arrayContaining(['감동', '성공', '실패']));
    expect(groups['감정']).not.toContain('위로');
    expect(groups['학교']).toEqual(expect.arrayContaining(['학점', '성적', '강의', '수업', '대외활동', '인턴']));
    expect(groups['직장']).toEqual(expect.arrayContaining(['출근룩', '꿀템', '워크숍', '야근']));
    expect(groups['직장']).not.toContain('출근길');
    expect(groups['직장']).not.toContain('퇴근');
  });
  it('여섯 개가 찼을 때 새 부문을 거부하고 해제한 두 자리를 앞에서부터 채운다', () => {
    expect(toggleAward(slots, '영화')).toBe(slots);
    const empty = toggleAward(toggleAward(slots, '사건'), '소비');
    expect(empty.map((slot) => slot.name)).toEqual(['음식', '', '만남', '노래', '', '감정']);
    const next = toggleAward(toggleAward(empty, '책'), '영화');
    expect(next.map((slot) => slot.name)).toEqual(['음식', '책', '만남', '노래', '영화', '감정']);
    next.forEach((slot, i) => expect(slot.photo).toBe(slots[i]?.photo));
  });
  it('전체 해제는 사진을 남기고 재선택한 순서대로 부문만 채운다', () => {
    const empty = clearAwards(slots);
    expect(empty.every((slot) => !slot.name)).toBe(true);
    const names = ['인턴', '꿀템', '사진', '최애', '성장', '소비'];
    const next = names.reduce(toggleAward, empty);
    expect(next.map((slot) => slot.name)).toEqual(names);
    next.forEach((slot, i) => expect(slot.photo).toBe(slots[i]?.photo));
  });
});
