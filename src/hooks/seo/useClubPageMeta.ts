/**
 * [동아리 > SEO] 동아리 주소의 검색 정보
 * 동아리 상세를 받으면 동아리명 제목·설명·구조화 데이터로 현재 주소의 검색 정보를 덮고, 없는 동아리(404)는 검색 제외로 둔다.
 * 동아리 주소(/clubs/{id})에서만 덮는다. TrackedPage의 기본 검색 정보가 나중에 다시 적용돼도 같은 값이 나오도록 등록해 둔다.
 */
import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { CLUB_PAGE_PATH } from '@/constants/seo';
import type { TClubDetail } from '@/types/club/TClub';
import { buildClubPageMeta } from '@/utils/seo/clubPageMeta';
import { applyPageMeta, setPageMetaOverride } from '@/utils/seo/pageMeta';

export default function useClubPageMeta(clubId: number, club: TClubDetail | undefined, notFound: boolean) {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    if (!CLUB_PAGE_PATH.test(pathname)) return;
    const meta = notFound ? { indexable: false } : club?.id === clubId ? buildClubPageMeta(club) : null;
    if (!meta) return;
    const release = setPageMetaOverride(pathname, meta);
    applyPageMeta(pathname);
    return release;
  }, [pathname, clubId, club, notFound]);
}
