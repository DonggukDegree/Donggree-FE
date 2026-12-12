/**
 * [동글맵] 첫 방문 튜토리얼 노출 상태. 개인정보 없이 브라우저 단위 불리언만 저장한다.
 * ×·배경·Esc로 닫거나 마지막 단계의 "시작하기"를 누르면 본 것으로 기록한다. 닫지 않고 지도를 떠나면 다음 방문에 다시 보여준다.
 */
import { createGuideSeenFlag } from '@/utils/guide';

const mapOnboardingSeen = createGuideSeenFlag('donggree.map.onboardingSeen');

export const hasSeenMapOnboarding = mapOnboardingSeen.hasSeen;
export const markMapOnboardingSeen = mapOnboardingSeen.markSeen;
