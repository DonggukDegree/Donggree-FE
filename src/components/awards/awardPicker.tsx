/** [올해의 어워즈] 선택한 순번을 고정하고 분류별로 하나씩 부문 교체 */
import { useEffect, useRef, useState } from 'react';

import AwardLabel from '@/components/awards/awardLabel';
import { AWARD_GROUPS } from '@/constants/awards';
import type { TAwardSlot } from '@/types/awards/TAwards';
import { trackEvent } from '@/utils/analytics/analytics';
import { awardToast } from '@/utils/awards/notice';
import { clearAwards, toggleAward } from '@/utils/awards/selection';

interface IProps {
  slots: TAwardSlot[];
  onChange: (slots: TAwardSlot[]) => void;
}

function AwardRow({ label, children }: { label: string; children: React.ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  useEffect(() => {
    const row = list.current;
    if (!row) return;
    const observer = new ResizeObserver(() => setOverflowing(row.scrollWidth > row.clientWidth));
    observer.observe(row);
    if (row.firstElementChild) observer.observe(row.firstElementChild);
    return () => observer.disconnect();
  }, []);
  function advance() {
    const row = list.current;
    if (!row) return;
    const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
    row.scrollTo({
      left: end ? 0 : row.scrollLeft + row.clientWidth * 0.75,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  return (
    <div className="award-row" data-rise>
      <h3>
        <AwardLabel bold>{label}</AwardLabel>
      </h3>
      <div ref={list} className="award-items" role="group" aria-label={label}>
        {children}
      </div>
      <button
        type="button"
        className="award-next"
        disabled={!overflowing}
        aria-label={label + ' 항목 넘기기'}
        onClick={advance}
      >
        <svg
          className="mx-auto size-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="m9 5 7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}

export default function AwardPicker({ slots, onChange }: IProps) {
  function pick(name: string) {
    trackEvent('awards_chip_click', { award_chip: name });
    const next = toggleAward(slots, name);
    if (next === slots) {
      trackEvent('awards_limit_reached', { award_chip: name });
      awardToast('최대 6개 부문까지 선택 가능해요');
      return;
    }
    const removed = slots.some((slot) => slot.name === name);
    trackEvent(removed ? 'awards_category_removed' : 'awards_category_changed', { award_chip: name });
    onChange(next);
  }
  function clear() {
    trackEvent('awards_clear_all');
    onChange(clearAwards(slots));
  }
  return (
    <section aria-labelledby="award-selection" className="award-picker">
      <div className="award-heading" data-rise data-award-view="awards_picker_view">
        <h2 id="award-selection">시상 부문</h2>
        <button type="button" onClick={clear} disabled={!slots.some((slot) => slot.name)}>
          <AwardLabel>전체 해제</AwardLabel>
        </button>
      </div>
      {AWARD_GROUPS.map(({ label, items }) => (
        <AwardRow label={label} key={label}>
          {items.map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={slots.some((slot) => slot.name === name)}
              aria-label={name}
              onClick={() => pick(name)}
            >
              <AwardLabel>{name}</AwardLabel>
            </button>
          ))}
        </AwardRow>
      ))}
    </section>
  );
}
