/**
 * [동아리] 상세 사진 옆으로 밀어 넘기기
 * 처음 민 방향이 가로일 때만 사진 띠가 손가락을 따라간다. 세로면 시트 스크롤이나 밀어서 닫기에 맡긴다.
 * 사진 칸에 touch-action: pan-y가 있어야 가로로 미는 동안 브라우저가 손짓을 가져가지 않는다.
 */
import { type TouchEvent, useRef, useState } from 'react';

import { getSwipedIndex, getSwipeOffset } from '@/utils/club/clubPhotoSwipe';

export default function usePhotoSwipe(index: number, count: number, onChange: (index: number) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const isHorizontal = useRef(false);
  // 미는 중이 아니면 null
  const [offset, setOffset] = useState<number | null>(null);

  const cancel = () => {
    start.current = null;
    isHorizontal.current = false;
    setOffset(null);
  };

  const handleStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    cancel();
    if (!touch || event.touches.length > 1 || count <= 1) return;
    start.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleMove = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (!start.current || !touch) return;
    const dx = touch.clientX - start.current.x;
    const dy = touch.clientY - start.current.y;
    if (!isHorizontal.current) {
      if (dx === 0 && dy === 0) return;
      if (Math.abs(dx) <= Math.abs(dy)) {
        start.current = null;
        return;
      }
      isHorizontal.current = true;
    }
    setOffset(getSwipeOffset(index, count, dx));
  };

  const handleEnd = (event: TouchEvent) => {
    const touch = event.changedTouches[0];
    if (start.current && isHorizontal.current && touch) {
      onChange(getSwipedIndex(index, count, touch.clientX - start.current.x));
    }
    cancel();
  };

  return { offset, handleStart, handleMove, handleEnd, cancel };
}
