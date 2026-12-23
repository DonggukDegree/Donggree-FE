/** [알림] 왼쪽으로 밀어 지우기 판단 */

// 삭제 버튼이 보이는 폭
export const SWIPE_OPEN_WIDTH = 84;
// 가로로 이만큼 움직이면 스크롤이 아니라 밀기로 본다.
export const SWIPE_START = 8;

export type TSwipeResult = 'closed' | 'open' | 'delete';

/** 손을 뗀 위치로 정한다. 절반 넘게 밀면 바로 지우고, 조금 밀면 삭제 버튼을 보여 준다. */
export const resolveSwipe = (offset: number, width: number): TSwipeResult => {
  const distance = -offset;
  if (width > 0 && distance > width / 2) return 'delete';
  return distance > SWIPE_OPEN_WIDTH / 2 ? 'open' : 'closed';
};
