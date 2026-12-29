/** [울타리치기] 풀이 스톱워치. 판과 따로 1초마다 다시 그려 게임판 전체가 매초 렌더되지 않게 한다. */
import { useEffect, useState } from 'react';

import { formatFenceTime, getFenceElapsedSeconds } from '@/utils/fence/fenceGrid';

export default function FenceStopwatch({
  startedAt,
  completedSeconds,
}: {
  startedAt: number;
  completedSeconds: number | null;
}) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (completedSeconds !== null) return;
    const timer = window.setInterval(() => setNow(performance.now()), 1000);
    return () => window.clearInterval(timer);
  }, [completedSeconds]);
  const seconds = completedSeconds ?? getFenceElapsedSeconds(startedAt, now);
  return (
    <span
      className="inline-flex items-center gap-1.5 text-base font-bold text-(--fence-ink) tabular-nums"
      aria-label={`풀이 시간 ${formatFenceTime(seconds)}`}
    >
      <svg
        className="h-4.5 w-4.5 text-(--fence-muted)"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2M10 2h4" strokeLinecap="round" />
      </svg>
      {formatFenceTime(seconds)}
    </span>
  );
}
