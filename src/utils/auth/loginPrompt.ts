/**
 * [동글맵] 비회원 로그인 유도 판정
 * 들어오자마자 띄우지 않고, 장소를 누르거나(place_click) 쓰기를 시도하거나(write) 지도에 15초 머무르면(timer) 띄운다.
 * 한 번 뜨면 닫을 수 없어 가장 먼저 생긴 계기만 기록한다. 회원은 어떤 경우에도 띄우지 않는다.
 */
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';

export type TLoginPromptTrigger = 'place_click' | 'timer' | 'write';
export type TLoginPromptPage = 'map' | 'map_place';

export const MAP_LOGIN_PROMPT_DELAY_MS = 15_000;

// 분석용 화면 구분. 장소 주소(/map/places/{id})인지 지도 자체(/map)인지만 나눈다.
export const getMapPromptPage = (pathname: string): TLoginPromptPage =>
  pathname.startsWith('/map/places/') ? 'map_place' : 'map';

/** 로그인 유도를 연다. 이미 떠 있으면 계기를 바꾸지 않고 false를 돌려준다. */
export const promptMapLogin = (trigger: TLoginPromptTrigger, pathname: string) => {
  const modal = useModalStore.getState();
  if (modal.type === 'mapLoginPrompt') return false;
  const page = getMapPromptPage(pathname);
  modal.openMapLoginPrompt({ trigger, page });
  trackEvent('login_prompt_shown', { trigger, page });
  return true;
};

/** 비회원이면 일정 시간 뒤 유도를 예약하고 취소 함수를 돌려준다. 회원이면 예약하지 않는다. */
export const scheduleMapLoginPrompt = (
  isGuest: boolean,
  onPrompt: (trigger: TLoginPromptTrigger) => void,
  delay = MAP_LOGIN_PROMPT_DELAY_MS,
) => {
  if (!isGuest) return () => {};
  const timer = setTimeout(() => onPrompt('timer'), delay);
  return () => clearTimeout(timer);
};

/** 장소 선택·쓰기 전에 확인한다. 비회원이면 유도를 띄우고 false(진행 중단)를 돌려준다. */
export const guardGuestAction = (
  isGuest: boolean,
  trigger: Exclude<TLoginPromptTrigger, 'timer'>,
  onPrompt: (trigger: TLoginPromptTrigger) => void,
) => {
  if (!isGuest) return true;
  onPrompt(trigger);
  return false;
};

// 지도를 떠나면 닫을 수 없는 유도 모달이 다른 화면에 남지 않도록 닫는다.
export const closeMapLoginPrompt = () => {
  const modal = useModalStore.getState();
  if (modal.type === 'mapLoginPrompt') modal.closeModal();
};
