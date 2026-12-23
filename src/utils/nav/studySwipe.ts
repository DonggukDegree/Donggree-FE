/** [학업] 화면을 옆으로 민 거리로 옮겨 갈 탭을 정한다. */
const SWIPE_THRESHOLD = 60;

/** 왼쪽으로 밀면 다음(1), 오른쪽으로 밀면 이전(-1), 짧거나 위아래 스크롤에 가까우면 그대로(0) */
export const getSwipeStep = (x: number, y: number) => {
  if (Math.abs(x) < SWIPE_THRESHOLD || Math.abs(x) < Math.abs(y) * 2) return 0;
  return x < 0 ? 1 : -1;
};
