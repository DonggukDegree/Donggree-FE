/**
 * [동글맵] 첫 방문 튜토리얼 노출 상태. 개인정보 없이 브라우저 단위 불리언만 저장한다.
 * 마지막 단계의 "시작하기"를 눌렀을 때만 본 것으로 기록해, 중간에 나가면 다음 방문에 다시 보여준다.
 */
import { createGuideSeenFlag } from '@/utils/guide';

const mapOnboardingSeen = createGuideSeenFlag('donggree.map.onboardingSeen');

export const hasSeenMapOnboarding = mapOnboardingSeen.hasSeen;
export const markMapOnboardingSeen = mapOnboardingSeen.markSeen;
