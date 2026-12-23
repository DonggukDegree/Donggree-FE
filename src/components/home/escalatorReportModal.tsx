/** [새 홈] 에스컬레이터 제보 창. 지금 상태를 하나 누르면 바로 보내고, 다시 누르면 내 제보가 바뀐다. */
import { useState } from 'react';

import RoadmapSheet from '@/components/roadmap/roadmapSheet';
import { useEscalators, useReportEscalator } from '@/hooks/commute/useEscalators';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { getEscalatorBasis, getEscalatorName } from '@/utils/home/escalator';

export default function EscalatorReportModal() {
  const { escalatorId, closeModal } = useModalStore();
  const { data } = useEscalators();
  const { mutate, isPending } = useReportEscalator();
  const [now] = useState(() => Date.now());
  const escalator = data?.find(({ id }) => id === escalatorId);
  if (!escalator) return null;

  const basis = getEscalatorBasis(escalator, now);
  const choices = [
    { stopped: true, label: '멈췄어요', count: escalator.stoppedCount, color: 'text-chip-red' },
    { stopped: false, label: '운행 중이에요', count: escalator.runningCount, color: 'text-chip-green' },
  ];
  const report = (stopped: boolean) => {
    trackEvent('escalator_report', { escalator: escalator.id, escalator_stopped: stopped });
    mutate({ id: escalator.id, stopped });
  };

  return (
    <RoadmapSheet title={`${getEscalatorName(escalator)} 에스컬레이터`} onClose={closeModal}>
      <p className="text-body-m text-coolgray-90">지금 어떤가요?</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {choices.map(({ stopped, label, count, color }) => (
          <button
            key={label}
            type="button"
            disabled={isPending}
            aria-pressed={escalator.myReport === stopped}
            onClick={() => report(stopped)}
            className="flex min-h-26 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-coolgray-20 transition-colors hover:bg-coolgray-90/5 disabled:opacity-50 aria-pressed:border-2 aria-pressed:border-primary-60"
          >
            <span className={`text-[17px] font-semibold ${color}`}>{label}</span>
            <span className="text-[14px] text-coolgray-90">{count}명</span>
          </button>
        ))}
      </div>
      {basis && <p className="mt-4 text-center text-[13px] text-coolgray-90">{basis}</p>}
    </RoadmapSheet>
  );
}
