/** [수강 로드맵] 모바일 학기 목록의 높이를 보고 있는 학기에 맞춰, 짧은 학기 아래에도 담을 과목이 바로 이어지게 한다. */
import { type RefObject, useLayoutEffect } from 'react';

// 헤더와 고정된 학점 막대에 가려지는 높이. 목록이 이보다 위에 있으면 화면에 보이지 않는다.
const STICKY_HEIGHT = 148;

export default function useCarouselHeight(
  carouselRef: RefObject<HTMLDivElement | null>,
  semesterId: string,
  isWide: boolean,
) {
  useLayoutEffect(() => {
    const carousel = carouselRef.current;
    const card = carousel?.querySelector<HTMLElement>(`[data-semester="${semesterId}"]`);
    if (!carousel || !card || isWide) return;

    const fit = () => {
      const before = carousel.offsetHeight;
      const { scrollY } = window; // 높이가 줄면 브라우저가 스크롤 위치를 먼저 당길 수 있어 바꾸기 전에 읽는다.
      const after = card.offsetHeight + Number.parseFloat(getComputedStyle(carousel).paddingBottom);
      const isHidden = carousel.getBoundingClientRect().bottom < STICKY_HEIGHT;
      carousel.style.transitionDuration = isHidden ? '0s' : '';
      carousel.style.height = `${after}px`;
      // 아래 요건을 보는 중이면 위쪽 높이가 바뀌어도 보던 자리가 움직이지 않게 한다.
      if (isHidden && after !== before) window.scrollTo({ top: scrollY + after - before, behavior: 'instant' });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(card);
    return () => observer.disconnect();
  }, [carouselRef, semesterId, isWide]);

  // 화면이 넓어지면 높이를 내용에 맡긴다.
  useLayoutEffect(() => {
    if (isWide) carouselRef.current?.style.removeProperty('height');
  }, [carouselRef, isWide]);
}
