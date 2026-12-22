/**
 * [동아리] 상세 사진 옆으로 밀기 계산
 * 손가락을 따라 사진 띠를 얼마나 옮길지, 손을 뗐을 때 몇 번째 사진을 보여줄지 정한다. dx는 px, 오른쪽이 양수다.
 */

const SWIPE_THRESHOLD_PX = 40;
// 첫 장과 마지막 장에서 더 밀면 끝이라는 느낌이 나도록 조금만 따라온다.
const EDGE_RESISTANCE = 0.3;

const isPastEdge = (index: number, count: number, dx: number) =>
  (dx > 0 && index === 0) || (dx < 0 && index === count - 1);

export const getSwipeOffset = (index: number, count: number, dx: number) =>
  isPastEdge(index, count, dx) ? dx * EDGE_RESISTANCE : dx;

export const getSwipedIndex = (index: number, count: number, dx: number) => {
  if (Math.abs(dx) < SWIPE_THRESHOLD_PX || isPastEdge(index, count, dx)) return index;
  return dx < 0 ? index + 1 : index - 1;
};
