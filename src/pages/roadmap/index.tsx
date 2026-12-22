/** [수강 로드맵] 저장한 계획과 남은 졸업 요건 조회, 진입 오류 처리 */
import Loading from '@/components/common/feedback/loading';
import StudyTabs from '@/components/common/navigation/studyTabs';
import RoadmapBoard from '@/components/roadmap/roadmapBoard';
import { ERROR_CODE } from '@/constants/errorCodes';
import useReportUnavailableNotice from '@/hooks/report/useReportUnavailableNotice';
import useRoadmap from '@/hooks/roadmap/useRoadmap';
import NotFound from '@/pages/exception/notFound';
import ServerError from '@/pages/exception/serverError';
import Redirect from '@/routes/redirect';
import { getErrorCode, getErrorStatus } from '@/utils/error';

export default function Roadmap() {
  const { data, isPending, isError, error, refetch, isFetching } = useRoadmap();
  const errorCode = isError ? getErrorCode(error) : undefined;
  const isUnsupportedDept = errorCode === ERROR_CODE.NO_REQUIREMENT;
  useReportUnavailableNotice(isUnsupportedDept ? error : null);

  // 판정 불가(404_2)는 안내 모달을 띄우는 동안 로딩을 보여준다.
  if (isPending || isUnsupportedDept || (isError && isFetching)) return <Loading />;
  if (isError) {
    if (errorCode === ERROR_CODE.NO_GRADUATION_REPORT) return <Redirect to="/upload" />;
    const status = getErrorStatus(error);
    if (!status || status >= 500) {
      return <ServerError error={error} source="roadmap" onRetry={() => refetch()} />;
    }
    return <NotFound error={error} source="roadmap" />;
  }
  return (
    <>
      <StudyTabs />
      <RoadmapBoard roadmap={data} />
    </>
  );
}
