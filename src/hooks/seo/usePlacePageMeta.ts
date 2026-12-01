/**
 * [동글맵 > SEO] 장소 주소의 검색 정보
 * 장소 상세를 받으면 장소명 제목·설명·구조화 데이터로 현재 주소의 검색 정보를 덮고, 없는 장소(404)는 검색 제외로 둔다.
 * TrackedPage의 기본 검색 정보가 나중에 다시 적용돼도 같은 값이 나오도록 덮어쓸 값을 등록해 둔다.
 */
import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

import type { TPlaceDetail } from '@/types/place/TPlace';
import { applyPageMeta, setPageMetaOverride } from '@/utils/seo/pageMeta';
import { buildPlacePageMeta } from '@/utils/seo/placePageMeta';

export default function usePlacePageMeta(placeId: number | null, place: TPlaceDetail | undefined, notFound: boolean) {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    if (placeId === null) return;
    const meta = notFound ? { indexable: false } : place?.id === placeId ? buildPlacePageMeta(place) : null;
    if (!meta) return;
    const release = setPageMetaOverride(pathname, meta);
    applyPageMeta(pathname);
    return release;
  }, [pathname, placeId, place, notFound]);
}
