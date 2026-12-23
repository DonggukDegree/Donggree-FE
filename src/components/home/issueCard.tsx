/** [새 홈] 오늘의 이슈. 등굣길 에스컬레이터 상태를 보여 주고, 누르면 제보 창을 연다. 조회에 실패하면 카드를 숨긴다. */
import { useEscalators } from '@/hooks/commute/useEscalators';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { getEscalatorName, getEscalatorStatus } from '@/utils/home/escalator';

const statusColor = (stopped: boolean | null) =>
  stopped === null ? 'text-coolgray-90' : stopped ? 'text-chip-red' : 'text-chip-green';

export default function IssueCard() {
  const { data } = useEscalators();
  const openEscalatorReport = useModalStore((state) => state.openEscalatorReport);
  if (!data?.length) return null;

  return (
    <section className="surface member-card is-wide">
      <h2>오늘의 이슈</h2>
      <ul className="-mx-2 -mb-2">
        {data.map((escalator) => {
          const { text, count } = getEscalatorStatus(escalator);
          return (
            <li key={escalator.id}>
              <button
                type="button"
                onClick={() => {
                  trackEvent('home_card_click', { home_card: 'escalator' });
                  openEscalatorReport(escalator.id);
                }}
                className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2 text-left transition-colors hover:bg-coolgray-90/5 active:bg-coolgray-90/5"
              >
                <span>
                  <span className="member-card-main block">{getEscalatorName(escalator)}</span>
                  <span className="member-card-sub block">에스컬레이터</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className={`member-card-main block ${statusColor(escalator.stopped)}`}>{text}</span>
                  {count > 0 && <span className="member-card-sub block">{count}명</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
