/**
 * [동글맵] 장소 목록 (모바일 시트·PC 왼쪽 패널 공용)
 * 별점 높은 순으로 이모지·이름·분류·별점·리뷰 수를 보여준다. 지도 위 칩으로 거른 결과를 그대로 받는다.
 * 각 줄은 장소 주소 링크라 검색엔진도 따라갈 수 있고, 누르면 화면 이동 없이 그 장소 정보를 연다.
 */
import { Link } from 'react-router-dom';

import { PLACE_CATEGORY_BY_VALUE } from '@/constants/place';
import { getPlacePagePath } from '@/constants/seo';
import type { TPlaceSummary } from '@/types/place/TPlace';
import { formatPlaceCategoryPath } from '@/utils/place/place';
import { formatAverageRating } from '@/utils/place/placeReview';

interface IPlaceListProps {
  places: TPlaceSummary[];
  bookmarkOnly: boolean; // 북마크한 장소만 보는 중
  onShowAll: () => void;
  onSelect: (place: TPlaceSummary, rank: number) => void; // rank: 목록에서 몇 번째인지(1부터)
}

export default function PlaceList({ places, bookmarkOnly, onShowAll, onSelect }: IPlaceListProps) {
  return (
    <>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-coolgray-10 bg-white px-5 py-3 lg:pt-5">
        <h2 className="text-button-m text-coolgray-90">
          {bookmarkOnly ? '북마크한 장소' : '장소'} <span className="text-primary-60">{places.length}</span>
        </h2>
        {bookmarkOnly ? (
          <button
            type="button"
            onClick={onShowAll}
            className="cursor-pointer text-body-s text-coolgray-60 underline underline-offset-2 hover:text-primary-60"
          >
            전체 보기
          </button>
        ) : (
          <span className="text-body-s text-coolgray-60">별점 높은 순</span>
        )}
      </div>
      {places.length === 0 ? (
        <p className="px-5 py-10 text-center text-body-s break-keep text-coolgray-60 redesign:text-coolgray-90">
          {bookmarkOnly ? '장소 상세에서 북마크하면 여기에 모여요.' : '보여줄 장소가 없어요.'}
        </p>
      ) : (
        <nav aria-label="동글맵 장소 목록">
          <ul>
            {places.map((place, index) => (
              <li key={place.id} className="border-b border-coolgray-10">
                <Link
                  to={getPlacePagePath(place.id)}
                  onClick={(event) => {
                    // 새 탭으로 열기(⌘·Ctrl·Shift 클릭)는 브라우저에 맡긴다.
                    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                    event.preventDefault();
                    onSelect(place, index + 1);
                  }}
                  className="flex items-center gap-3 px-5 py-3 hover:bg-coolgray-10"
                >
                  <span aria-hidden="true" className="text-heading-6">
                    {PLACE_CATEGORY_BY_VALUE[place.category].emoji}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body-m text-coolgray-90">{place.name}</span>
                    <span className="truncate text-body-xs text-coolgray-60">{formatPlaceCategoryPath(place)}</span>
                  </span>
                  {place.averageRating === null ? (
                    <span className="shrink-0 text-body-xs text-coolgray-60">리뷰 없음</span>
                  ) : (
                    <span className="flex shrink-0 items-center gap-1 text-body-s">
                      <span className="font-semibold text-primary-60">★{formatAverageRating(place.averageRating)}</span>
                      <span className="text-coolgray-60 redesign:text-coolgray-90">
                        <span className="sr-only">리뷰 </span>({place.reviewCount})
                      </span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
