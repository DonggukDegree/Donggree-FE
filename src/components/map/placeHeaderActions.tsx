/**
 * [동글맵] 장소 상세 머리 오른쪽 작은 원형 버튼(북마크·공유)
 * 카테고리·가게명 줄 오른쪽 끝에 흐린 회색으로 둔다. 북마크하면 아이콘과 원형 테두리가 노랗게 채워진다.
 * 북마크는 본인만 보는 서버 저장이며, 비회원이 누르면 북마크 대신 로그인 유도를 띄운다.
 * 공유는 휴대폰이면 기기 공유 화면으로, PC면 장소 링크 복사로 보낸다(동아리·게임 결과 공유와 같은 방식).
 */
import { toast } from 'sonner';

import Bookmark from '@/assets/icons/bookmark.svg?react';
import Share from '@/assets/icons/share.svg?react';
import usePublicViewer from '@/hooks/auth/usePublicViewer';
import { useBookmarkedPlaceIds, useTogglePlaceBookmark } from '@/hooks/place/usePlaceBookmarks';
import type { TPlaceDetail } from '@/types/place/TPlace';
import { trackEvent } from '@/utils/analytics/analytics';
import { guardGuestAction, promptLogin } from '@/utils/auth/loginPrompt';
import { placeShareText, placeShareUrl } from '@/utils/place/placeShare';
import { shareText } from '@/utils/share/shareText';

const BUTTON_CLASS =
  'flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border bg-white transition-colors';
const IDLE_CLASS = 'border-coolgray-20 text-[#a2a9b0] hover:border-coolgray-30 hover:text-coolgray-60';
// 북마크한 장소는 아이콘 채움과 원형 테두리를 같은 노랑으로.
const BOOKMARKED_CLASS = 'border-[#f2c200] text-[#f2c200]';

export default function PlaceHeaderActions({ place }: { place: TPlaceDetail }) {
  const isBookmarked = useBookmarkedPlaceIds().includes(place.id);
  const toggleBookmark = useTogglePlaceBookmark();
  const { isGuest } = usePublicViewer();

  const bookmark = () => {
    if (!guardGuestAction(isGuest, 'favorite', (trigger) => promptLogin(trigger, window.location.pathname))) return;
    trackEvent('place_bookmark_toggle', { place_category: place.category, place_bookmark_on: !isBookmarked });
    toggleBookmark(place.id, !isBookmarked);
  };

  const share = async () => {
    const outcome = await shareText(placeShareText(place, placeShareUrl(place.id, window.location.origin)));
    if (outcome === 'copied') toast.success('장소 링크를 복사했어요.');
    if (outcome === 'failed') toast.error('공유하지 못했어요. 잠시 후 다시 시도해주세요.');
    if (outcome === 'shared' || outcome === 'copied') trackEvent('place_shared', { place_category: place.category });
  };

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        aria-label={isBookmarked ? '북마크 해제' : '북마크'}
        aria-pressed={isBookmarked}
        onClick={bookmark}
        className={`${BUTTON_CLASS} ${isBookmarked ? BOOKMARKED_CLASS : IDLE_CLASS}`}
      >
        <Bookmark aria-hidden="true" className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
      </button>
      <button
        type="button"
        aria-label="공유하기"
        onClick={() => void share()}
        className={`${BUTTON_CLASS} ${IDLE_CLASS}`}
      >
        <Share aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
