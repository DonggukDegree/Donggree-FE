/**
 * [동글맵] 모바일 아래 시트 끌기 (장소 목록·장소 정보 공용)
 * 손잡이와 버튼 줄은 포인터로, 내용(data-sheet-scroll)은 터치로 끈다. 내용은 시트가 다 펼쳐지기 전에는 시트를 움직이고,
 * 다 펼쳐진 뒤에는 평소처럼 스크롤하다가 맨 위에서 아래로 당길 때만 시트를 내린다.
 * 끄는 동안의 높이만 상태로 들고 있고, 손을 떼면 가까운 단계나 튕긴 방향의 단계로 넘긴다.
 */
import { type MouseEvent, type PointerEvent, useEffect, useEffectEvent, useRef, useState } from 'react';

import type { TPlaceSheetMethod } from '@/constants/analytics';
import { clampSheetHeight, settleSheetStage, type TMapSheetStage } from '@/utils/place/mapSheet';

// 이만큼 움직이기 전에는 버튼을 누르는 중으로 본다.
const DRAG_START_PX = 6;

// isActive: 시트를 끄는 중으로 정해짐(그 전에는 스크롤이나 버튼 누르기일 수 있다).
type TDrag = {
  isActive: boolean;
  startY: number;
  startHeight: number;
  mapHeight: number;
  lastY: number;
  lastAt: number;
  speed: number;
};

export default function useMapSheetDrag(
  stage: TMapSheetStage,
  onStageChange: (stage: TMapSheetStage, method: TPlaceSheetMethod) => void,
) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const drag = useRef<TDrag | null>(null);
  const moved = useRef(false);
  const [dragHeight, setDragHeight] = useState<number | null>(null);

  const begin = (clientY: number, time: number) => {
    const sheet = sheetRef.current;
    moved.current = false;
    if (!sheet?.parentElement) return;
    drag.current = {
      isActive: false,
      startY: clientY,
      startHeight: sheet.offsetHeight,
      mapHeight: sheet.parentElement.clientHeight,
      lastY: clientY,
      lastAt: time,
      speed: 0,
    };
  };

  const move = (clientY: number, time: number) => {
    const current = drag.current;
    if (!current) return;
    if (Math.abs(clientY - current.startY) >= DRAG_START_PX) moved.current = true;
    if (time > current.lastAt) current.speed = (current.lastY - clientY) / (time - current.lastAt);
    current.lastY = clientY;
    current.lastAt = time;
    setDragHeight(clampSheetHeight(current.startHeight + current.startY - clientY, current.mapHeight));
  };

  // 손을 멈춘 채 잠시 있다 떼면 튕긴 것으로 보지 않는다.
  const end = (time: number) => {
    const current = drag.current;
    drag.current = null;
    setDragHeight(null);
    if (!current || !moved.current) return;
    const height = clampSheetHeight(current.startHeight + current.startY - current.lastY, current.mapHeight);
    onStageChange(settleSheetStage(height, time - current.lastAt > 80 ? 0 : current.speed, current.mapHeight), 'drag');
  };

  const cancel = () => {
    drag.current = null;
    setDragHeight(null);
  };

  const headerHandlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || !event.isPrimary) return;
      // 마우스가 손잡이 밖으로 빠르게 나가도 놓치지 않게 누른 요소가 계속 받는다. 끌지 않으면 그 버튼이 그대로 눌린다.
      if (event.target instanceof Element) event.target.setPointerCapture(event.pointerId);
      begin(event.clientY, event.timeStamp);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!drag.current || !event.isPrimary) return;
      if (!moved.current && Math.abs(event.clientY - drag.current.startY) < DRAG_START_PX) return;
      move(event.clientY, event.timeStamp);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (event.isPrimary) end(event.timeStamp);
    },
    onPointerCancel: cancel,
  };

  // 끌고 나서 손을 뗀 자리의 버튼이나 장소가 눌리지 않게 한다. 키보드로 누른 것(detail 0)은 막지 않는다.
  const onClickCapture = (event: MouseEvent) => {
    if (!moved.current || event.detail === 0) return;
    moved.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const startTouch = useEffectEvent((touch: Touch, time: number) => begin(touch.clientY, time));
  const cancelTouch = useEffectEvent(cancel);

  const moveTouch = useEffectEvent((event: TouchEvent, touch: Touch, startX: number, scrollArea: Element) => {
    const current = drag.current;
    if (!current) return false;
    if (!current.isActive) {
      const pulledDown = touch.clientY - current.startY;
      if (pulledDown === 0) return false;
      // 가로로 밀거나, 다 펼쳐진 내용을 스크롤하는 중이면 브라우저에 맡긴다. 맨 위에서 아래로 당길 때만 시트를 내린다.
      const isSideways = Math.abs(touch.clientX - startX) > Math.abs(pulledDown);
      if (isSideways || (stage === 'full' && (scrollArea.scrollTop > 0 || pulledDown < 0))) {
        drag.current = null;
        return false;
      }
      current.isActive = true;
    }
    if (event.cancelable) event.preventDefault();
    move(touch.clientY, event.timeStamp);
    return true;
  });

  const finishTouch = useEffectEvent((time: number) => end(time));

  // 스크롤을 막아야 하는 순간이 있어 passive가 아닌 리스너를 직접 붙인다(React의 onTouchMove는 passive).
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    let scrollArea: Element | null = null;
    let startX = 0;
    let isDragging = false;
    const onStart = (event: TouchEvent) => {
      const [touch, ...others] = event.touches;
      const target = event.target instanceof Element ? event.target : null;
      isDragging = false;
      // 내용 안에서 뜨는 리뷰 작성·신고 창(fixed)을 만질 때는 뒤 시트를 움직이지 않는다.
      scrollArea = target?.closest('.fixed') ? null : (target?.closest('[data-sheet-scroll]') ?? null);
      if (!scrollArea) return;
      if (!touch || others.length > 0 || window.matchMedia('(min-width: 1024px)').matches) {
        scrollArea = null;
        cancelTouch();
        return;
      }
      startX = touch.clientX;
      startTouch(touch, event.timeStamp);
    };
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (scrollArea && touch) isDragging = moveTouch(event, touch, startX, scrollArea);
    };
    const onEnd = (event: TouchEvent) => {
      if (!scrollArea) return;
      if (isDragging && event.type === 'touchend') finishTouch(event.timeStamp);
      else cancelTouch();
      scrollArea = null;
    };
    sheet.addEventListener('touchstart', onStart, { passive: true });
    sheet.addEventListener('touchmove', onMove, { passive: false });
    sheet.addEventListener('touchend', onEnd);
    sheet.addEventListener('touchcancel', onEnd);
    return () => {
      sheet.removeEventListener('touchstart', onStart);
      sheet.removeEventListener('touchmove', onMove);
      sheet.removeEventListener('touchend', onEnd);
      sheet.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  return { sheetRef, dragHeight, headerHandlers, onClickCapture };
}
