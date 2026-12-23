/** [새 홈] 오늘의 이슈. 등굣길 에스컬레이터 상태를 보여 주고, 누르면 제보 창을 연다. */
import { useModalStore } from '@/stores/modalStore';
import type { TEscalator } from '@/types/commute/TEscalator';
import { trackEvent } from '@/utils/analytics/analytics';
import { getEscalatorName, getEscalatorStatus } from '@/utils/home/escalator';

const statusColor = (stopped: boolean | null) =>
  stopped === null ? 'text-coolgray-90' : stopped ? 'text-chip-red' : 'text-chip-green';

export default function IssueCard({ escalators, isWide }: { escalators: TEscalator[]; isWide: boolean }) {
  const openEscalatorReport = useModalStore((state) => state.openEscalatorReport);
  return (
    <section className={`surface member-card ${isWide ? 'is-wide' : ''}`}>
      <h2 className="flex justify-between">
        오늘의 이슈<span>에스컬레이터</span>
      </h2>
      <ul className="-mx-2 -mb-2 flex flex-1 flex-col justify-around">
        {escalators.map((escalator) => {
          const { text, count } = getEscalatorStatus(escalator);
          return (
            <li key={escalator.id}>
              <button
                type="button"
                onClick={() => {
                  trackEvent('home_card_click', { home_card: 'escalator' });
                  openEscalatorReport(escalator.id);
                }}
                className="flex min-h-13 w-full cursor-pointer flex-col justify-center rounded-xl px-2 text-left transition-colors hover:bg-coolgray-90/5 active:bg-coolgray-90/5"
              >
                <span className="text-[14px] leading-5 font-medium whitespace-nowrap">
                  {getEscalatorName(escalator)}
                </span>
                <span className="flex items-center justify-between gap-1 whitespace-nowrap">
                  <span className={`flex items-center gap-1.5 ${statusColor(escalator.stopped)}`}>
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
                    <span className="text-[16px] leading-6 font-bold">{text}</span>
                  </span>
                  {count > 0 && <span className="member-card-sub">{count}명 제보</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
