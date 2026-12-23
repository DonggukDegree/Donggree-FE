/** [새 홈] 오늘의 이슈. 등굣길 에스컬레이터마다 카드 하나로 상태를 보여 주고, 누르면 제보 창을 연다. */
import { useModalStore } from '@/stores/modalStore';
import type { TEscalator } from '@/types/commute/TEscalator';
import { trackEvent } from '@/utils/analytics/analytics';
import { getEscalatorName, getEscalatorStatus } from '@/utils/home/escalator';

const statusColor = (stopped: boolean | null) =>
  stopped === null ? 'text-coolgray-90' : stopped ? 'text-chip-red' : 'text-chip-green';

export default function IssueCards({ escalators }: { escalators: TEscalator[] }) {
  const openEscalatorReport = useModalStore((state) => state.openEscalatorReport);
  return escalators.map((escalator) => {
    const { text, count } = getEscalatorStatus(escalator);
    return (
      <button
        key={escalator.id}
        type="button"
        onClick={() => {
          trackEvent('home_card_click', { home_card: 'escalator' });
          openEscalatorReport(escalator.id);
        }}
        className="surface member-card cursor-pointer"
      >
        <span className="text-[13px] leading-4.5 font-medium">{getEscalatorName(escalator)}</span>
        <span className="member-card-sub">에스컬레이터</span>
        <span className="mt-auto flex items-baseline gap-1.5">
          <span className={`text-[16px] leading-6 font-semibold ${statusColor(escalator.stopped)}`}>{text}</span>
          {count > 0 && <span className="member-card-sub">{count}명</span>}
        </span>
      </button>
    );
  });
}
