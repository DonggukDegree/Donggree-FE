/** [수강 로드맵] 이수, 계획, 남은 학점 막대 */
import '@/components/roadmap/creditMeter.css';

import { useEffect, useState } from 'react';

import { PROGRESS_GRADIENT } from '@/constants/progress';

interface ICreditMeterProps {
  earned: number;
  planned: number;
  left: number;
  target: number;
}

const PLAN_PATTERN = 'repeating-linear-gradient(135deg, #ffb870 0 4px, #ffe3c4 4px 8px)';

export default function CreditMeter({ earned, planned, left, target }: ICreditMeterProps) {
  // 처음 열 때 학업 리포트의 달성률 막대처럼 0에서 차오른다.
  const [isFilled, setIsFilled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsFilled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const earnedWidth = Math.min(100, (earned / target) * 100);
  const plannedWidth = Math.min(100 - earnedWidth, (planned / target) * 100);
  return (
    <div>
      <div
        role="img"
        aria-label={`이수 ${earned}학점, 계획 ${planned}학점, 남음 ${left}학점`}
        className="relative h-6 redesign:h-2.5 overflow-hidden rounded-full bg-coolgray-10 lg:h-5"
      >
        {/* 계획 막대를 이수 막대 밑까지 깔고 이수 막대 끝을 둥글게 겹쳐, 두 막대가 끊기지 않고 이어져 보이게 한다. */}
        <div
          className="credit-meter-planned absolute inset-y-0 left-0 rounded-full transition-[width] duration-1000 ease-out motion-reduce:transition-none"
          style={{ width: isFilled && plannedWidth > 0 ? `${earnedWidth + plannedWidth}%` : '0%' }}
        />
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-1000 ease-out motion-reduce:transition-none"
          style={{ width: isFilled ? `${earnedWidth}%` : '0%', background: PROGRESS_GRADIENT }}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] leading-5 text-coolgray-60 tabular-nums max-[359px]:gap-x-2 max-[359px]:text-xs lg:mt-2.5 lg:gap-x-5 lg:text-sm">
        <Legend label="이수" value={earned} background="var(--color-primary-60)" />
        <Legend label="계획" value={planned} background={PLAN_PATTERN} />
        <Legend label="남음" value={left} background="var(--color-coolgray-20)" />
        <span className="ml-auto">
          <b className="font-semibold text-coolgray-90">{earned + planned}</b> / {target}학점
        </span>
      </div>
    </div>
  );
}

function Legend({ label, value, background }: { label: string; value: number; background: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i aria-hidden className="h-3 w-3 rounded-[3px]" style={{ background }} />
      {label} <b className="font-semibold text-coolgray-90">{value}</b>
    </span>
  );
}
