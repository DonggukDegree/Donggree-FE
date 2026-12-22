/**
 * [동아리] 상세 시트 밀어서 닫기 판단
 * 손가락 움직임이 시트를 끄는 것인지, 손을 뗐을 때 닫을 만큼 밀었는지를 정한다. 거리 단위는 px, 아래쪽이 양수다.
 */

// 이만큼 내리면 천천히 밀었어도 닫는다.
const CLOSE_DISTANCE_PX = 100;
// 짧게 밀어도 이 속도(px/ms)보다 빠르게 튕기면 닫는다. 살짝 스친 것은 거리로 거른다.
const FLICK_VELOCITY = 0.5;
const FLICK_MIN_DISTANCE_PX = 24;
// 손을 떼기 직전 이 시간(ms) 동안의 움직임으로 속도를 잰다. 멈췄다가 떼면 0이 된다.
const VELOCITY_WINDOW_MS = 100;

export type TDragSample = { y: number; time: number };

// 내용이 맨 위에 있을 때 아래로 미는 움직임만 시트를 끈다. 위로 밀기, 가로 밀기, 내용 스크롤 중에는 브라우저 스크롤에 맡긴다.
export const startsSheetDrag = (dx: number, dy: number, scrollTop: number) =>
  scrollTop <= 0 && dy > 0 && dy > Math.abs(dx);

export const getReleaseVelocity = (samples: TDragSample[], releasedAt: number) => {
  const recent = samples.filter((sample) => releasedAt - sample.time <= VELOCITY_WINDOW_MS);
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (!first || !last) return 0;
  return (last.y - first.y) / Math.max(1, releasedAt - first.time);
};

// 많이 내렸어도 다시 위로 튕기며 떼면 닫지 않는다.
export const shouldCloseSheet = (distance: number, velocity: number) => {
  if (velocity <= -FLICK_VELOCITY) return false;
  return distance >= CLOSE_DISTANCE_PX || (distance >= FLICK_MIN_DISTANCE_PX && velocity >= FLICK_VELOCITY);
};
