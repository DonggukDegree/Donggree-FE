/**
 * [마이페이지 > 포인트 내역] 페이지 (/my-page/points)
 * 위에 현재 총 포인트, 아래에 적립 내역(최신순, 20개씩)을 보여 준다. 목록 끝에 가까워지면 다음 20개를 자동으로 이어 받고,
 * 받는 동안 깜빡이는 줄 뼈대를 보여 준다.
 * 제목 옆 ? 툴팁에 어떤 활동에 얼마를 주는지 요약한다.
 */
import Loading from '@/components/common/feedback/loading';
import Skeleton, { LoadMoreStatus } from '@/components/common/feedback/skeleton';
import PageIcon from '@/components/common/pageIcon';
import PointHistoryList from '@/components/point/pointHistoryList';
import PointRuleTooltip from '@/components/point/pointRuleTooltip';
import usePointHistories from '@/hooks/point/usePointHistories';
import usePointSummary from '@/hooks/point/usePointSummary';
import useInView from '@/hooks/useInView';
import useLoadMoreTrigger from '@/hooks/useLoadMoreTrigger';
import NotFound from '@/pages/exception/notFound';
import { formatPoints } from '@/utils/point/point';

export default function Points() {
  // 내역이 길어 화면보다 커져도 페이드인이 켜지도록 조금이라도 보이면 켠다.
  const [ref, isInView] = useInView(0);
  const summary = usePointSummary();
  const { histories, hasNextPage, fetchNextPage, isFetchingNextPage, ...historyQuery } = usePointHistories();
  const loadMoreRef = useLoadMoreTrigger({
    canLoadMore: Boolean(hasNextPage),
    isLoading: historyQuery.isPending || isFetchingNextPage,
    onLoadMore: () => void fetchNextPage(),
    itemCount: histories.length,
  });

  if (summary.isPending || historyQuery.isPending) return <Loading />;
  if (summary.isError) return <NotFound error={summary.error} source="points" />;
  if (historyQuery.isError) return <NotFound error={historyQuery.error} source="points" />;

  return (
    <div
      ref={ref}
      className={`mx-auto flex w-full max-w-160 flex-col gap-8 redesign:gap-5 px-4 py-8 redesign:max-lg:pt-5 lg:py-16 ${isInView ? 'animate-fade-in-up' : 'opacity-0'}`}
    >
      <div className="relative flex items-center gap-2 redesign:[&_h1]:flex redesign:[&_h1]:items-center redesign:[&_h1]:gap-2">
        <h1 className="text-heading-4 text-coolgray-90">
          <PageIcon name="master" />
          포인트 내역
        </h1>
        <PointRuleTooltip />
      </div>

      <section
        aria-label="현재 포인트"
        className="flex items-center justify-between gap-4 rounded-2xl bg-primary-30 px-6 py-5"
      >
        <span className="text-body-m text-coolgray-90">현재 포인트</span>
        <span className="text-heading-4 text-primary-60">{formatPoints(summary.data.totalPoints)}</span>
      </section>

      <section aria-label="적립 내역" className="flex flex-col items-center gap-4">
        <h2 className="self-start text-button-m text-coolgray-90">적립 내역</h2>
        <PointHistoryList histories={histories} />
        {isFetchingNextPage && (
          <ul className="flex w-full flex-col divide-y divide-coolgray-10">
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index} className="flex items-center justify-between gap-4 py-4">
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-5 w-14" />
              </li>
            ))}
          </ul>
        )}
        <div ref={loadMoreRef} aria-hidden />
        <LoadMoreStatus isLoading={isFetchingNextPage} />
      </section>
    </div>
  );
}
