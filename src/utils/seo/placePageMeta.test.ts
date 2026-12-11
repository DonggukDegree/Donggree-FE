/** [동글맵 > SEO 회귀] 장소 주소의 제목·설명·구조화 데이터 */
import { describe, expect, it } from 'vitest';

import type { TPlaceDetail } from '@/types/place/TPlace';
import {
  buildPlaceDescription,
  buildPlaceJsonLd,
  buildPlacePageMeta,
  getPlaceCategoryLabel,
  getPlaceTitleKeyword,
} from '@/utils/seo/placePageMeta';

const place = (overrides: Partial<TPlaceDetail> = {}): TPlaceDetail => ({
  id: 12,
  name: '동국반점',
  category: 'RESTAURANT',
  subCategory: 'CHINESE',
  latitude: 37.5581,
  longitude: 127.0002,
  averageRating: 4.25,
  reviewCount: 3,
  tags: [],
  businessHours: null,
  description: '짜장면이 맛있는\n학교 앞 중국집',
  menus: [],
  createdAt: '2026-11-01T10:00:00',
  updatedAt: '2026-11-02T10:00:00',
  version: 1,
  registrantNickname: '김아코',
  registrantStaff: false,
  ...overrides,
});

describe('장소 주소 검색 정보', () => {
  it('제목은 "장소명 - 동국대생이 추천하는 충무로 {분류} 맛집 | 동그리"', () => {
    expect(buildPlacePageMeta(place()).title).toBe('동국반점 - 동국대생이 추천하는 충무로 중식 맛집 | 동그리');
  });

  it('제목 분류: 음식점·카페·술집만 맛집, 기타 상세 분류는 대분류나 "장소"', () => {
    const keyword = (category: TPlaceDetail['category'], subCategory: TPlaceDetail['subCategory']) =>
      getPlaceTitleKeyword({ category, subCategory });
    expect(keyword('RESTAURANT', 'RESTAURANT_ETC')).toBe('맛집');
    expect(keyword('CAFE', 'DESSERT')).toBe('디저트/베이커리 맛집');
    expect(keyword('CAFE', 'CAFE_ETC')).toBe('카페 맛집');
    expect(keyword('BAR', 'BAR_ETC')).toBe('술집 맛집');
    expect(keyword('STUDY', 'STUDY_CAFE')).toBe('스터디카페/독서실');
    expect(keyword('LIFE', 'PRINT')).toBe('인쇄/복사');
    expect(keyword('ETC', 'ETC')).toBe('장소');
  });

  it('설명은 분류·장소명·장소 설명·리뷰 요약을 한 줄로 묶음', () => {
    expect(buildPlaceDescription(place())).toBe(
      '동국대 근처 음식점 · 중식 동국반점. 짜장면이 맛있는 학교 앞 중국집. 리뷰 3개, 평균 별점 4.3. 동그리 동글맵에서 학생 리뷰를 확인해 보세요.',
    );
  });

  it('기타 상세 분류는 대분류만, 설명·리뷰가 없으면 기본 문장만', () => {
    const plain = place({
      category: 'STUDY',
      subCategory: 'STUDY_ETC',
      description: null,
      reviewCount: 0,
      averageRating: null,
    });
    expect(getPlaceCategoryLabel(plain)).toBe('스터디');
    expect(buildPlaceDescription(plain)).toBe(
      '동국대 근처 스터디 동국반점. 동그리 동글맵에서 학생 리뷰를 확인해 보세요.',
    );
  });

  it('설명은 155자 안으로 자름', () => {
    const description = buildPlaceDescription(place({ description: '가'.repeat(400) }));
    expect(description.length).toBeLessThanOrEqual(155);
    expect(description.endsWith('…')).toBe(true);
  });

  it('음식점은 Restaurant·대표 주소·좌표·평점을 구조화 데이터로 냄', () => {
    expect(buildPlaceJsonLd(place())).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Restaurant',
      'name': '동국반점',
      'url': 'https://donggree.site/map/places/12',
      'servesCuisine': '중식',
      'geo': { '@type': 'GeoCoordinates', 'latitude': 37.5581, 'longitude': 127.0002 },
      'aggregateRating': { '@type': 'AggregateRating', 'ratingValue': 4.3, 'reviewCount': 3, 'bestRating': 5 },
    });
  });

  it('카페·술집은 사업장 타입, 학교 시설이 섞인 분류는 Place, 리뷰가 없으면 평점 없음', () => {
    expect(buildPlaceJsonLd(place({ category: 'CAFE', subCategory: 'COFFEE' }))['@type']).toBe('CafeOrCoffeeShop');
    expect(buildPlaceJsonLd(place({ category: 'BAR', subCategory: 'PUB' }))['@type']).toBe('BarOrPub');
    const library = buildPlaceJsonLd(
      place({ category: 'STUDY', subCategory: 'LIBRARY', reviewCount: 0, averageRating: null }),
    );
    expect(library['@type']).toBe('Place');
    expect(library).not.toHaveProperty('aggregateRating');
    expect(library).not.toHaveProperty('servesCuisine');
  });
});
