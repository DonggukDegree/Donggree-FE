/**
 * [동아리] 손을 댔을 때만 잠깐 보이는 버튼 (상세 사진, 목록 배너의 좌우 화살표)
 * 손을 대면 바로 보이고, 손을 뗀 뒤 잠시 지나면 사라진다.
 * 숨은 버튼 자리를 누른 손짓이 막 나타난 버튼을 누르지 않도록, 누를 수 있는 상태(isReady)는 손을 뗀 조금 뒤에 켠다.
 */
import { useEffect, useRef, useState } from 'react';

const HIDE_DELAY_MS = 2000;
const READY_DELAY_MS = 100;

export default function useTouchReveal() {
  const [isShown, setIsShown] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const handleStart = () => {
    clearTimers();
    setIsShown(true);
    setIsTouching(true);
  };

  const handleEnd = () => {
    clearTimers();
    setIsTouching(false);
    timers.current = [
      window.setTimeout(() => setIsReady(true), READY_DELAY_MS),
      window.setTimeout(() => {
        setIsShown(false);
        setIsReady(false);
      }, HIDE_DELAY_MS),
    ];
  };

  return { isShown, isReady, isTouching, handleStart, handleEnd };
}
