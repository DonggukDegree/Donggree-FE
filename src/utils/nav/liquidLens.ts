/**
 * [공용 > 바텀바] 선택 표시(물방울)의 움직임
 * 스프링으로 목표 자리까지 미끄러지고 빠를수록 옆으로 늘어난다. 손가락으로 밀면 따라오다가 놓은 자리의 탭을 고른다.
 * 매 프레임 바뀌는 값이라 React 상태로 두지 않고 요소의 스타일을 직접 바꾼다.
 */
interface ILensElements {
  bar: HTMLElement;
  tabs: HTMLElement; // 원래 메뉴. 물방울이 지나는 자리는 가려 글자가 겹치지 않게 한다
  lens: HTMLElement;
  copy: HTMLElement; // 물방울 안에 확대해 보여주는 같은 메뉴
}

const DRAG_START_PX = 6;
const FOLLOW = { stiffness: 900, damping: 52 };
const SETTLE = { stiffness: 300, damping: 25 };
const LIFT = { stiffness: 420, damping: 27 };
const STEPS = 4;

const spring = (position: number, velocity: number, target: number, k: typeof FOLLOW, seconds: number) => {
  const nextVelocity = velocity + ((target - position) * k.stiffness - velocity * k.damping) * seconds;
  return [position + nextVelocity * seconds, nextVelocity] as const;
};

export const createLiquidLens = (
  { bar, tabs, lens, copy }: ILensElements,
  count: number,
  onSelect: (index: number) => void,
) => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;
  let cell = 0;
  let [x, velocity, target] = [0, 0, 0];
  let [lift, liftVelocity] = [0, 0];
  let pointer: number | null = null;
  let startX = 0;
  let isDragging = false;
  let blockClick = false;
  let frame = 0;
  let last = 0;

  const paint = () => {
    const stretch = Math.min(Math.abs(velocity) / 2400, 0.3);
    const scaleX = 1 + 0.1 * lift + stretch;
    const scaleY = 1 + 0.16 * lift - stretch * 0.5;
    const overflow = (cell * (scaleX - 1)) / 2;
    const [from, to] = [x - overflow, x + cell + overflow];
    lens.style.transform = `translateX(${x}px) scale(${scaleX}, ${scaleY})`;
    copy.style.transform = `translateX(${-x}px)`;
    const mask =
      current < 0
        ? 'none'
        : `linear-gradient(90deg, #000 ${from}px, #0000 ${from + 3}px, #0000 ${to - 3}px, #000 ${to}px)`;
    tabs.style.setProperty('mask-image', mask);
    tabs.style.setProperty('-webkit-mask-image', mask);
  };

  const rest = () => {
    x = target;
    velocity = 0;
    lift = 0;
    liftVelocity = 0;
    paint();
  };

  const tick = (now: number) => {
    const seconds = Math.min((now - last) / 1000, 0.034) / STEPS;
    last = now;
    for (let step = 0; step < STEPS; step += 1) {
      [x, velocity] = spring(x, velocity, target, isDragging ? FOLLOW : SETTLE, seconds);
      const isMoving = pointer !== null || Math.abs(target - x) > cell * 0.35;
      [lift, liftVelocity] = spring(lift, liftVelocity, isMoving ? 1 : 0, LIFT, seconds);
    }
    const isResting =
      pointer === null &&
      Math.abs(target - x) < 0.2 &&
      Math.abs(velocity) < 4 &&
      Math.abs(lift) < 0.004 &&
      Math.abs(liftVelocity) < 0.05;
    if (isResting) {
      frame = 0;
      rest();
      return;
    }
    paint();
    frame = requestAnimationFrame(tick);
  };

  const run = () => {
    if (reducedMotion.matches) {
      rest();
      return;
    }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const measure = () => {
    cell = tabs.clientWidth / count;
    lens.style.width = `${cell}px`;
    copy.style.width = `${tabs.clientWidth}px`;
    target = Math.max(0, current) * cell;
    rest();
  };

  const lensLeft = (clientX: number) =>
    Math.max(0, Math.min(tabs.clientWidth - cell, clientX - tabs.getBoundingClientRect().left - cell / 2));

  const onPointerDown = (event: PointerEvent) => {
    if (pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    startX = event.clientX;
    blockClick = false;
    run();
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    if (!isDragging && Math.abs(event.clientX - startX) > DRAG_START_PX) {
      isDragging = true;
      bar.setPointerCapture(event.pointerId);
    }
    if (!isDragging) return;
    target = lensLeft(event.clientX);
    run();
  };
  const release = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    const wasDragging = isDragging;
    isDragging = false;
    const index = Math.round(lensLeft(event.clientX) / cell);
    target = Math.max(0, current) * cell;
    if (wasDragging) {
      // 밀고 나서 손을 뗀 자리의 탭이 한 번 더 눌리지 않게 한다.
      blockClick = true;
      window.setTimeout(() => (blockClick = false), 60);
      if (event.type === 'pointerup' && index !== current) onSelect(index);
    }
    run();
  };
  const onClickCapture = (event: MouseEvent) => {
    if (!blockClick) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const observer = new ResizeObserver(measure);
  observer.observe(tabs);
  bar.addEventListener('pointerdown', onPointerDown);
  bar.addEventListener('pointermove', onPointerMove);
  bar.addEventListener('click', onClickCapture, true);
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  return {
    /** 선택한 탭으로 물방울을 옮긴다. 처음에는 움직임 없이 그 자리에 둔다. */
    aim: (index: number) => {
      const isFirst = current < 0;
      current = index;
      lens.style.opacity = index < 0 ? '0' : '1';
      target = Math.max(0, index) * cell;
      if (isFirst || index < 0) rest();
      else run();
    },
    destroy: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      bar.removeEventListener('pointerdown', onPointerDown);
      bar.removeEventListener('pointermove', onPointerMove);
      bar.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    },
  };
};
