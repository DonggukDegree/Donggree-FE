/**
 * [동아리] 사용 설명 첫 방문 노출 상태
 * 동아리 쇼핑에 처음 들어오면 사용 설명을 자동으로 띄우고, 어떤 방법으로든 닫으면 본 것으로 기록한다.
 */
import { createGuideSeenFlag } from '@/utils/guide';

const clubGuideSeen = createGuideSeenFlag('donggree.clubs.guideSeen');

export const hasSeenClubGuide = clubGuideSeen.hasSeen;
export const markClubGuideSeen = clubGuideSeen.markSeen;
