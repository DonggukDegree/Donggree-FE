/**
 * [동글맵] 북마크 목록 버튼과 작은 팝업
 * 지도 오른쪽 아래 확대·축소 버튼 밑의 원형 버튼. 누르면 버튼 왼쪽에 내가 북마크한 장소 목록이 작게 뜬다(페이지 전환 없음).
 * 목록은 본인 북마크만, 최근 북마크한 순이며 이미 받은 지도 장소 목록에서 고른다(숨긴 장소는 빠진다).
 * 장소를 누르면 팝업을 닫고 그 장소 상세를 연다(지도도 그 장소로 옮겨진다). 바깥을 누르거나 Esc로 닫는다.
 * 비회원이 누르면 목록 대신 로그인 유도를 띄운다.
 */
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

import Bookmark from '@/assets/icons/bookmark.svg?react';
import { PLACE_CATEGORY_BY_VALUE } from '@/constants/place';
import usePublicViewer from '@/hooks/auth/usePublicViewer';
import { useBookmarkedPlaceIds } from '@/hooks/place/usePlaceBookmarks';
import type { TPlaceSummary } from '@/types/place/TPlace';
import { trackEvent } from '@/utils/analytics/analytics';
import { guardGuestAction, promptLogin } from '@/utils/auth/loginPrompt';
import { formatPlaceCategoryPath } from '@/utils/place/place';
import { pickBookmarkedPlaces } from '@/utils/place/placeShare';

interface IPlaceBookmarkPopoverProps {
  places: TPlaceSummary[];
  onSelect: (place: TPlaceSummary) => void;
}

export default function PlaceBookmarkPopover({ places, onSelect }: IPlaceBookmarkPopoverProps) {
  const [open, setOpen] = useState(false);
  const bookmarkIds = useBookmarkedPlaceIds();
  const bookmarked = pickBookmarkedPlaces(places, bookmarkIds);
  const { isGuest } = usePublicViewer();
  const { pathname } = useLocation();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutside);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    if (!guardGuestAction(isGuest, 'favorite', (trigger) => promptLogin(trigger, pathname))) return;
    trackEvent('place_bookmarks_open');
    setOpen(true);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="북마크 목록"
        aria-expanded={open}
        aria-controls="place-bookmark-popover"
        onClick={toggle}
        className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white shadow-md hover:text-primary-60 ${
          open ? 'text-primary-60' : 'text-coolgray-90'
        }`}
      >
        <Bookmark aria-hidden="true" className="h-6 w-6" />
      </button>
      {open && (
        <div
          id="place-bookmark-popover"
          role="dialog"
          aria-label="북마크한 장소"
          className="absolute top-0 right-full mr-3 flex max-h-72 w-60 flex-col overflow-hidden rounded-2xl bg-white shadow-lg"
        >
          <p className="flex items-center gap-1.5 border-b border-coolgray-10 px-4 py-3 text-button-s text-coolgray-90">
            <Bookmark aria-hidden="true" className="h-4 w-4 fill-current text-[#f2c200]" />
            북마크
            <span className="text-coolgray-60">{bookmarked.length}</span>
          </p>
          {bookmarked.length === 0 ? (
            <p className="px-4 py-6 text-center text-body-s break-keep text-coolgray-60 redesign:text-coolgray-90">
              장소 상세에서 북마크하면 여기에 모여요.
            </p>
          ) : (
            <ul className="flex flex-col overflow-y-auto py-1">
              {bookmarked.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onSelect(place);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-2 text-left hover:bg-coolgray-10"
                  >
                    <span aria-hidden="true" className="text-body-m">
                      {PLACE_CATEGORY_BY_VALUE[place.category].emoji}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-body-s text-coolgray-90">{place.name}</span>
                      <span className="truncate text-body-xs text-coolgray-60">{formatPlaceCategoryPath(place)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
