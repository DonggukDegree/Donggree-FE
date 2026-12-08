/**
 * [공용] 비회원 로그인 유도 판정 (동글맵·동아리 쇼핑)
 * 들어오자마자 띄우지 않고, 장소·동아리를 누르거나(place_click·club_click) 찜·쓰기를 시도하거나(favorite·write)
 * 화면에 15초 머무르면(timer) 띄운다. 한 번 뜨면 닫을 수 없어 가장 먼저 생긴 계기만 기록한다. 회원은 어떤 경우에도 띄우지 않는다.
 * 15초가 됐을 때 사용 설명(동글맵 튜토리얼·동아리 쇼핑 사용 설명)을 보고 있으면 덮지 않고, 설명을 닫은 뒤 띄운다.
 */
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';

export type TLoginPromptTrigger = 'place_click' | 'club_click' | 'favorite' | 'timer' | 'write';
export type TLoginPromptPage = 'map' | 'map_place' | 'clubs' | 'club_page';

export const LOGIN_PROMPT_DELAY_MS = 15_000;

// 분석용 화면 구분. 동아리 주소(/clubs/{id})·동아리 쇼핑(/clubs), 동글맵 장소 주소(/map/places/{id})·지도(/map)를 나눈다.
export const getLoginPromptPage = (pathname: string): TLoginPromptPage => {
  if (pathname.startsWith('/clubs/')) return 'club_page';
  if (pathname === '/clubs') return 'clubs';
  return pathname.startsWith('/map/places/') ? 'map_place' : 'map';
};

/** 로그인 유도를 연다. 이미 떠 있으면 계기를 바꾸지 않고 false를 돌려준다. */
export const promptLogin = (trigger: TLoginPromptTrigger, pathname: string) => {
  const modal = useModalStore.getState();
  if (modal.type === 'loginPrompt') return false;
  const page = getLoginPromptPage(pathname);
  modal.openLoginPrompt({ trigger, page });
  trackEvent('login_prompt_shown', { trigger, page });
  return true;
};

const GUIDE_MODAL_TYPES: ReadonlySet<string | null> = new Set(['mapOnboarding', 'clubGuide']);

/** 비회원이면 일정 시간 뒤 유도를 예약하고 취소 함수를 돌려준다. 회원이면 예약하지 않는다. */
export const scheduleLoginPrompt = (
  isGuest: boolean,
  onPrompt: (trigger: TLoginPromptTrigger) => void,
  delay = LOGIN_PROMPT_DELAY_MS,
) => {
  if (!isGuest) return () => {};
  let stopWaiting = () => {};
  const timer = setTimeout(() => {
    if (!GUIDE_MODAL_TYPES.has(useModalStore.getState().type)) {
      onPrompt('timer');
      return;
    }
    stopWaiting = useModalStore.subscribe((state) => {
      if (GUIDE_MODAL_TYPES.has(state.type)) return;
      stopWaiting();
      onPrompt('timer');
    });
  }, delay);
  return () => {
    clearTimeout(timer);
    stopWaiting();
  };
};

/** 장소·동아리 선택이나 찜·쓰기 전에 확인한다. 비회원이면 유도를 띄우고 false(진행 중단)를 돌려준다. */
export const guardGuestAction = (
  isGuest: boolean,
  trigger: Exclude<TLoginPromptTrigger, 'timer'>,
  onPrompt: (trigger: TLoginPromptTrigger) => void,
) => {
  if (!isGuest) return true;
  onPrompt(trigger);
  return false;
};

// 화면을 떠나면 닫을 수 없는 유도 모달이 다른 화면에 남지 않도록 닫는다.
export const closeLoginPrompt = () => {
  const modal = useModalStore.getState();
  if (modal.type === 'loginPrompt') modal.closeModal();
};
