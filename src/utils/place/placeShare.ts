/** [동글맵] 장소 공유 문구와 북마크 목록. 공유 문구는 검색 제목과 같은 분류 문구를 쓴다. */
import { getPlacePagePath } from '@/constants/seo';
import type { TPlaceDetail, TPlaceSummary } from '@/types/place/TPlace';
import { getPlaceTitleKeyword } from '@/utils/seo/placePageMeta';

export const placeShareUrl = (placeId: number, origin: string) => new URL(getPlacePagePath(placeId), origin).href;

export const placeShareText = (place: Pick<TPlaceDetail, 'name' | 'category' | 'subCategory'>, url: string) =>
  [
    `📍 ${place.name.replace(/\s+/g, ' ').trim()} - 동국대생이 추천하는 충무로 ${getPlaceTitleKeyword(place)}`,
    `🔗 ${url}`,
  ].join('\n');

/** 북마크 ID 순서(최근 북마크 먼저)대로 지도 장소 목록에서 고른다. 목록에 없는 장소(숨김 등)는 뺀다. */
export const pickBookmarkedPlaces = (places: TPlaceSummary[], bookmarkIds: number[]) => {
  const byId = new Map(places.map((place) => [place.id, place]));
  return bookmarkIds.flatMap((id) => byId.get(id) ?? []);
};
