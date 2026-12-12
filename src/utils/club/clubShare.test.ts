/** [동아리] 상세 공유 문구 검사 */
import { describe, expect, it } from 'vitest';

import { clubShareText, clubShareUrl } from '@/utils/club/clubShare';

describe('clubShareUrl', () => {
  it('현재 사이트 주소 기준 동아리 주소를 만든다', () => {
    expect(clubShareUrl(12, 'https://donggree.site')).toBe('https://donggree.site/clubs/12');
  });
});

describe('clubShareText', () => {
  it('동아리 이름과 주소를 두 줄로 담는다', () => {
    expect(clubShareText('동그리 밴드', 'https://donggree.site/clubs/12')).toBe(
      '🛍️ 동그리 밴드 - 안전한 동국대 동아리 쇼핑은 동그리에서\n🔗 https://donggree.site/clubs/12',
    );
  });

  it('이름의 줄바꿈·연속 공백은 한 칸으로 줄인다', () => {
    expect(clubShareText('  동그리\n  밴드 ', 'https://donggree.site/clubs/1')).toBe(
      '🛍️ 동그리 밴드 - 안전한 동국대 동아리 쇼핑은 동그리에서\n🔗 https://donggree.site/clubs/1',
    );
  });
});
