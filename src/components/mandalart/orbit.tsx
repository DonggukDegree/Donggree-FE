/** [만다라트 > 랜딩] 여섯 장을 한 번 그리고 회전할 때는 위치와 불투명도만 조정한다. */
import { useEffect, useRef } from 'react';

import { draw } from '@/utils/mandalart/draw';
import { createExample } from '@/utils/mandalart/plan';

export default function Orbit({ onFront }: { onFront: (theme: number) => void }) {
  const deck = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = deck.current!;
    const cards = Array.from({ length: 6 }, (_, j) => {
      const card = document.createElement('canvas');
      card.width = 720;
      card.height = 900;
      draw(card, createExample((j + 2) % 6), 'full');
      container.append(card);
      return card;
    });
    const narrow = matchMedia('(max-width:1023px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let last = 0,
      phase = 0,
      frame = 0,
      front = 2;
    function orbit(now: number) {
      if (last && !reduced.matches && !document.hidden)
        phase += Math.min(75, now - last) / (narrow.matches ? 5300 : 4750);
      last = now;
      const arc = narrow.matches ? 48 : 32;
      const nearest = (2 + Math.round(phase)) % 6;
      if (front !== nearest) {
        front = nearest;
        onFront(front);
      }
      cards.forEach((card, j) => {
        const angle = (((((j - phase) % 6) + 9) % 6) - 3) * arc;
        const h = Math.abs(angle);
        const end = narrow.matches ? 89 : 95,
          fade = Math.min(1, Math.max(0, (end - h) / (narrow.matches ? 32 : 26)));
        card.style.visibility = h >= end ? 'hidden' : 'visible';
        card.style.opacity = String(fade * fade * (3 - 2 * fade));
        card.style.zIndex = String(200 - Math.round(angle));
        card.style.transform = 'translate(-50%,-50%) rotate(' + angle + 'deg) translateY(calc(-1 * var(--r)))';
      });
      if (!reduced.matches) frame = requestAnimationFrame(orbit);
    }
    const refresh = () => {
      cancelAnimationFrame(frame);
      last = 0;
      orbit(performance.now());
    };
    narrow.addEventListener('change', refresh);
    reduced.addEventListener('change', refresh);
    refresh();
    return () => {
      cancelAnimationFrame(frame);
      container.replaceChildren();
      narrow.removeEventListener('change', refresh);
      reduced.removeEventListener('change', refresh);
    };
  }, [onFront]);
  return <div id="deck" ref={deck} aria-hidden="true" />;
}
