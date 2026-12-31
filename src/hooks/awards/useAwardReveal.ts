/** [올해의 어워즈] 섹션별 첫 노출을 기록하고, 모션 설정에 따라 한 번씩 떠오른다. */
import { type RefObject, useLayoutEffect } from 'react';

import { trackOncePerVisit } from '@/utils/analytics/analytics';
import { observeAwardTime } from '@/utils/awards/visibleTime';

export default function useAwardReveal(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const page = root.current;
    if (!page) return;
    const stopTiming = observeAwardTime();
    if (!('IntersectionObserver' in window)) return stopTiming;
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nodes = page.querySelectorAll('[data-rise], [data-award-view]');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.08) continue;
          const node = entry.target;
          const event = node.getAttribute('data-award-view');
          if (event === 'awards_picker_view' || event === 'awards_poster_view' || event === 'awards_actions_view')
            trackOncePerVisit(event);
          if (animate && node.hasAttribute('data-rise')) {
            node.classList.remove('award-waiting');
            node.classList.add('award-arrived');
          }
          observer.unobserve(node);
        }
      },
      { threshold: 0.08 },
    );
    nodes.forEach((node) => {
      if (animate && node.hasAttribute('data-rise')) node.classList.add('award-waiting');
      observer.observe(node);
    });
    return () => {
      stopTiming();
      observer.disconnect();
      nodes.forEach((node) => node.classList.remove('award-waiting', 'award-arrived'));
    };
  }, [root]);
}
