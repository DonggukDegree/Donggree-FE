/** [졸업 판정] 성적표 확인 후 화면 코드와 요약을 함께 요청한다. */
import { Suspense } from 'react';

import Loading from '@/components/common/feedback/loading';
import useReportSummary from '@/hooks/report/useReportSummary';
import { Graduation } from '@/routes/lazyPages';
import TrackedPage from '@/routes/trackedPage';

export default function GraduationRoute() {
  // 화면이 지연 로드되는 동안에도 조회가 시작되도록 훅은 경계 밖에 둔다.
  // 조회 기록은 기존대로 코드가 준비되고 화면이 마운트될 때만 남긴다.
  const summary = useReportSummary();
  return (
    <Suspense fallback={<Loading />}>
      <TrackedPage>
        <Graduation summary={summary} />
      </TrackedPage>
    </Suspense>
  );
}
