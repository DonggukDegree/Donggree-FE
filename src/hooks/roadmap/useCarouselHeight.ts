/** [수강 로드맵] 모바일 학기 목록의 높이를 보고 있는 학기에 맞춰, 짧은 학기 아래에도 담을 과목이 바로 이어지게 한다. */
import { type RefObject, useLayoutEffect } from 'react';

export default function useCarouselHeight(
  carouselRef: RefObject<HTMLDivElement | null>,
  meterRef: RefObject<HTMLDivElement | null>,
  semesterId: string,
  isWide: boolean,
) {
  // 학점 범례가 두 줄이 되어도 학기 선택 헤더가 막대 바로 아래에 붙도록 한다.
  useLayoutEffect(() => {
    const meter = meterRef.current;
    const board = meter?.parentElement;
    if (!meter || !board || isWide) return;
    const measure = () => board.style.setProperty('--meter-height', `${meter.getBoundingClientRect().height}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(meter, { box: 'border-box' });
    return () => {
      observer.disconnect();
      board.style.removeProperty('--meter-height');
    };
  }, [meterRef, isWide]);

  useLayoutEffect(() => {
    const carousel = carouselRef.current;
    const meter = meterRef.current;
    const card = carousel?.querySelector<HTMLElement>(`[data-semester="${semesterId}"]`);
    if (!carousel || !card || !meter || isWide) return;

    const fit = () => {
      const before = carousel.offsetHeight;
      const { scrollY } = window; // 높이가 줄면 브라우저가 스크롤 위치를 먼저 당길 수 있어 바꾸기 전에 읽는다.
      const after = card.offsetHeight + Number.parseFloat(getComputedStyle(carousel).paddingBottom);
      const isHidden = carousel.getBoundingClientRect().bottom <= meter.getBoundingClientRect().bottom;
      carousel.style.transitionDuration = isHidden ? '0s' : '';
      carousel.style.height = `${after}px`;
      // 아래 요건을 보는 중이면 위쪽 높이가 바뀌어도 보던 자리가 움직이지 않게 한다.
      if (isHidden && after !== before) window.scrollTo({ top: scrollY + after - before, behavior: 'instant' });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(card);
    return () => observer.disconnect();
  }, [carouselRef, meterRef, semesterId, isWide]);

  // 화면이 넓어지면 높이를 내용에 맡긴다.
  useLayoutEffect(() => {
    if (isWide) carouselRef.current?.style.removeProperty('height');
  }, [carouselRef, isWide]);
}
