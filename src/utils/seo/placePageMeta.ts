/**
 * [동글맵 > SEO] 장소 주소(/map/places/{id})의 제목·설명·구조화 데이터
 * 장소 상세 응답만으로 만든다. 주소는 서버에 저장하지 않아 좌표(geo)로 위치를 알린다.
 * 음식점·카페·술집만 사업장 타입을 쓰고, 스터디·생활 등 학교 시설이 섞인 분류는 일반 장소(Place)로 둔다.
 */
import { PLACE_CATEGORY_BY_VALUE, PLACE_SUB_CATEGORY_LABELS } from '@/constants/place';
import { getCanonicalUrl, getPlacePagePath, SITE_NAME, type TJsonLd, type TPageMetaOverride } from '@/constants/seo';
import type { TPlaceCategory, TPlaceDetail } from '@/types/place/TPlace';

const DESCRIPTION_MAX_LENGTH = 155;

const SCHEMA_TYPES: Partial<Record<TPlaceCategory, string>> = {
  RESTAURANT: 'Restaurant',
  CAFE: 'CafeOrCoffeeShop',
  BAR: 'BarOrPub',
};

// 줄바꿈·연속 공백을 한 칸으로 줄이고 길면 말줄임한다.
const compact = (text: string) => text.replace(/\s+/g, ' ').trim();
const truncate = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`);

// "음식점 · 한식"처럼 보여주고, 기타 상세 분류는 대분류만 쓴다.
export const getPlaceCategoryLabel = (place: Pick<TPlaceDetail, 'category' | 'subCategory'>) => {
  const category = PLACE_CATEGORY_BY_VALUE[place.category].label;
  return place.subCategory.endsWith('ETC') ? category : `${category} · ${PLACE_SUB_CATEGORY_LABELS[place.subCategory]}`;
};

// 검색 제목에 넣을 분류. 음식점·카페·술집은 "일식 맛집"처럼 맛집을 붙이고, 그 밖의 분류는 상세 분류명(기타면 "장소")만 쓴다.
const FOOD_CATEGORIES: readonly TPlaceCategory[] = ['RESTAURANT', 'CAFE', 'BAR'];
export const getPlaceTitleKeyword = (place: Pick<TPlaceDetail, 'category' | 'subCategory'>) => {
  const isEtc = place.subCategory.endsWith('ETC');
  if (!FOOD_CATEGORIES.includes(place.category)) return isEtc ? '장소' : PLACE_SUB_CATEGORY_LABELS[place.subCategory];
  if (!isEtc) return `${PLACE_SUB_CATEGORY_LABELS[place.subCategory]} 맛집`;
  return place.category === 'RESTAURANT' ? '맛집' : `${PLACE_CATEGORY_BY_VALUE[place.category].label} 맛집`;
};

export const buildPlaceTitle = (place: Pick<TPlaceDetail, 'name' | 'category' | 'subCategory'>) =>
  `${compact(place.name)} - 동국대생이 추천하는 충무로 ${getPlaceTitleKeyword(place)} | ${SITE_NAME}`;

export const buildPlaceDescription = (place: TPlaceDetail) => {
  const parts = [`동국대 근처 ${getPlaceCategoryLabel(place)} ${place.name}.`];
  const own = compact(place.description ?? '');
  if (own) parts.push(own.endsWith('.') ? own : `${own}.`);
  if (place.reviewCount > 0 && place.averageRating !== null)
    parts.push(`리뷰 ${place.reviewCount}개, 평균 별점 ${place.averageRating.toFixed(1)}.`);
  parts.push('동그리 동글맵에서 학생 리뷰를 확인해 보세요.');
  return truncate(parts.join(' '), DESCRIPTION_MAX_LENGTH);
};

export const buildPlaceJsonLd = (place: TPlaceDetail): TJsonLd => {
  const type = SCHEMA_TYPES[place.category] ?? 'Place';
  const own = compact(place.description ?? '');
  return {
    '@context': 'https://schema.org',
    '@type': type,
    'name': place.name,
    'url': getCanonicalUrl(getPlacePagePath(place.id)),
    'description': own ? truncate(own, 300) : buildPlaceDescription(place),
    'geo': { '@type': 'GeoCoordinates', 'latitude': place.latitude, 'longitude': place.longitude },
    ...(type === 'Restaurant' && !place.subCategory.endsWith('ETC')
      ? { servesCuisine: PLACE_SUB_CATEGORY_LABELS[place.subCategory] }
      : {}),
    // 평점은 동그리 회원이 남긴 리뷰가 있을 때만 알린다.
    ...(place.reviewCount > 0 && place.averageRating !== null
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            'ratingValue': Number(place.averageRating.toFixed(1)),
            'reviewCount': place.reviewCount,
            'bestRating': 5,
            'worstRating': 1,
          },
        }
      : {}),
  };
};

export const buildPlacePageMeta = (place: TPlaceDetail): TPageMetaOverride => ({
  title: buildPlaceTitle(place),
  description: buildPlaceDescription(place),
  jsonLd: [buildPlaceJsonLd(place)],
});
