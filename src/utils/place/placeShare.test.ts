/** [동글맵] 장소 공유 문구와 북마크 목록 검사 */
import { describe, expect, it } from 'vitest';

import type { TPlaceSummary } from '@/types/place/TPlace';
import { pickBookmarkedPlaces, placeShareText, placeShareUrl } from '@/utils/place/placeShare';

const place = (id: number, name: string): TPlaceSummary => ({
  id,
  name,
  category: 'RESTAURANT',
  subCategory: 'KOREAN',
  latitude: 37.559,
  longitude: 126.999,
  averageRating: null,
  reviewCount: 0,
  tags: [],
});

describe('placeShareUrl', () => {
  it('현재 사이트 주소 기준 장소 주소를 만든다', () => {
    expect(placeShareUrl(5, 'https://donggree.site')).toBe('https://donggree.site/map/places/5');
  });
});

describe('placeShareText', () => {
  it('음식점은 상세 분류 맛집 문구와 주소를 두 줄로 담는다', () => {
    expect(placeShareText(place(5, ' 동국  반점 '), 'https://donggree.site/map/places/5')).toBe(
      '📍 동국 반점 - 동국대생이 추천하는 충무로 한식 맛집\n🔗 https://donggree.site/map/places/5',
    );
  });

  it('맛집이 아닌 기타 분류는 장소로 쓴다', () => {
    expect(
      placeShareText({ name: '필동 문구', category: 'ETC', subCategory: 'ETC' }, 'https://x.test/map/places/1'),
    ).toContain('충무로 장소');
  });
});

describe('pickBookmarkedPlaces', () => {
  it('북마크 순서대로 고르고 지도 목록에 없는 장소는 뺀다', () => {
    const places = [place(1, '가'), place(2, '나'), place(3, '다')];
    expect(pickBookmarkedPlaces(places, [3, 9, 1]).map((item) => item.id)).toEqual([3, 1]);
  });
});
