/**
 * [공용 > 바텀바] 스크롤에 따라 바텀바와 상단 버튼 숨기기
 * 아래로 내리면 숨기고, 위로 올리거나 끝에 닿으면 보여준다. 숨은 동안 화면 맨 위나 맨 아래를 누르면 메뉴만 다시 나오고
 * 그 누름으로 뒤에 있는 버튼이 눌리지는 않는다. 창(모달, 시트)이 떠 있으면 그 안의 버튼을 가로채지 않는다.
 */
import { useEffect, useRef, useState } from 'react';

const TOP_ZONE_PX = 84;
const BOTTOM_ZONE_PX = 108;
const MIN_MOVE_PX = 7;
const START_PX = 50;

export default function useBarVisibility(pathname: string) {
  // 숨긴 화면의 주소를 기억해, 다른 화면으로 가면 바로 다시 보인다.
  const [hiddenPath, setHiddenPath] = useState<string | null>(null);
  const isHidden = hiddenPath === pathname;
  const hiddenRef = useRef(isHidden);

  useEffect(() => {
    hiddenRef.current = isHidden;
  }, [isHidden]);

  useEffect(() => {
    let last = window.scrollY;
    let isRevealing = false;
    const onScroll = () => {
      const { scrollY, innerHeight } = window;
      if (Math.abs(scrollY - last) < MIN_MOVE_PX) return;
      const isEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
      setHiddenPath(scrollY > last && scrollY > START_PX && !isEnd ? pathname : null);
      last = scrollY;
    };
    const onPointerDown = (event: PointerEvent) => {
      isRevealing = false;
      if (!hiddenRef.current) return;
      if (event.target instanceof Element && event.target.closest('.fixed, [role="dialog"]')) return;
      if (event.clientY >= TOP_ZONE_PX && event.clientY <= window.innerHeight - BOTTOM_ZONE_PX) return;
      if (window.matchMedia('(min-width: 1024px)').matches) return;
      isRevealing = true;
      setHiddenPath(null);
    };
    const onClick = (event: MouseEvent) => {
      if (!isRevealing) return;
      isRevealing = false;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick, true);
    };
  }, [pathname]);

  return isHidden;
}
