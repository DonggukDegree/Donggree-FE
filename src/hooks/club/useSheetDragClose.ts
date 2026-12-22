/**
 * [동아리] 상세 시트 밀어서 닫기 (모바일과 태블릿)
 * 내용이 맨 위일 때 아래로 밀면 시트가 손가락을 따라 내려오고, 충분히 내리거나 튕기면 닫는다. 덜 내리면 제자리로 돌아간다.
 * PC(lg 이상)는 가운데 모달이라 쓰지 않는다. 끄는 동안 매번 다시 그리지 않도록 위치는 요소에 직접 넣는다.
 * 반환한 ref는 스크롤되는 시트 요소에 단다.
 */
import { useEffect, useEffectEvent, useRef } from 'react';

import { getReleaseVelocity, shouldCloseSheet, startsSheetDrag, type TDragSample } from '@/utils/club/clubSheetDrag';

const SLIDE_MS = 200;

export default function useSheetDragClose(onClose: () => void) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;

    let start: { x: number; y: number } | null = null;
    let isDragging = false;
    let isClosing = false;
    let distance = 0;
    let samples: TDragSample[] = [];
    let closeTimer: number | undefined;

    const slideTo = (transform: string) => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      sheet.style.transition = reduced ? 'none' : `transform ${SLIDE_MS}ms ease-out`;
      sheet.style.transform = transform;
      return reduced ? 0 : SLIDE_MS;
    };

    const reset = () => {
      if (isDragging) slideTo('');
      start = null;
      isDragging = false;
    };

    const handleStart = (event: TouchEvent) => {
      if (isClosing) return;
      // 두 손가락 확대 중이거나 이미 확대한 화면에서는 화면 이동을 방해하지 않는다.
      const isZoomed = (window.visualViewport?.scale ?? 1) > 1.01;
      const touch = event.touches[0];
      if (!touch || event.touches.length > 1 || isZoomed || window.matchMedia('(min-width: 1024px)').matches) {
        reset();
        return;
      }
      start = { x: touch.clientX, y: touch.clientY };
      isDragging = false;
      distance = 0;
      samples = [{ y: touch.clientY, time: event.timeStamp }];
    };

    const handleMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!start || !touch) return;
      const { clientX, clientY } = touch;
      const dx = clientX - start.x;
      const dy = clientY - start.y;
      if (!isDragging) {
        if (dx === 0 && dy === 0) return;
        // 스크롤이 이미 시작됐으면(cancelable 아님) 이번 손짓은 끝까지 스크롤로 둔다.
        if (!event.cancelable || !startsSheetDrag(dx, dy, sheet.scrollTop)) {
          start = null;
          return;
        }
        isDragging = true;
        sheet.style.transition = 'none';
      }
      event.preventDefault();
      distance = Math.max(0, dy);
      samples = [...samples.slice(-9), { y: clientY, time: event.timeStamp }];
      sheet.style.transform = `translateY(${distance}px)`;
    };

    const handleEnd = (event: TouchEvent) => {
      if (!isDragging || !shouldCloseSheet(distance, getReleaseVelocity(samples, event.timeStamp))) {
        reset();
        return;
      }
      start = null;
      isDragging = false;
      isClosing = true;
      closeTimer = window.setTimeout(close, slideTo('translateY(100%)'));
    };

    // 끄는 동안 스크롤을 막아야 해서 passive가 아닌 touchmove를 직접 단다(React의 onTouchMove는 passive).
    sheet.addEventListener('touchstart', handleStart, { passive: true });
    sheet.addEventListener('touchmove', handleMove, { passive: false });
    sheet.addEventListener('touchend', handleEnd);
    sheet.addEventListener('touchcancel', reset);
    return () => {
      window.clearTimeout(closeTimer);
      sheet.removeEventListener('touchstart', handleStart);
      sheet.removeEventListener('touchmove', handleMove);
      sheet.removeEventListener('touchend', handleEnd);
      sheet.removeEventListener('touchcancel', reset);
    };
  }, []);

  return sheetRef;
}
