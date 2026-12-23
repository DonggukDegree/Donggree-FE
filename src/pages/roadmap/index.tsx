/** [수강 로드맵] 저장한 계획과 남은 졸업 요건 조회, 신입생의 학과 선택, 진입 오류 처리 */
import Loading from '@/components/common/feedback/loading';
import StudyTabs from '@/components/common/navigation/studyTabs';
import { FreshmanDepartmentStart } from '@/components/roadmap/freshmanDepartment';
import RoadmapBoard from '@/components/roadmap/roadmapBoard';
import { ERROR_CODE } from '@/constants/errorCodes';
import useReportUnavailableNotice from '@/hooks/report/useReportUnavailableNotice';
import useChangeRoadmapDepartment from '@/hooks/roadmap/useChangeRoadmapDepartment';
import useRoadmap from '@/hooks/roadmap/useRoadmap';
import NotFound from '@/pages/exception/notFound';
import ServerError from '@/pages/exception/serverError';
import StudentOnly from '@/pages/exception/studentOnly';
import Redirect from '@/routes/redirect';
import { getErrorCode, getErrorStatus } from '@/utils/error';
import { isStudentOnlyError } from '@/utils/user/memberType';

export default function Roadmap() {
  const { data, isPending, isError, error, refetch, isFetching } = useRoadmap();
  const { mutate: changeDepartment, isPending: isChanging } = useChangeRoadmapDepartment();
  const errorCode = isError ? getErrorCode(error) : undefined;
  const isUnsupportedDept = errorCode === ERROR_CODE.NO_REQUIREMENT;
  useReportUnavailableNotice(isUnsupportedDept ? error : null);

  // 판정 불가(404_2)는 안내 모달을 띄우는 동안 로딩을 보여준다.
  // 학과를 바꾸는 동안에는 예전 계획을 고칠 수 없도록 화면을 닫는다.
  if (isPending || isChanging || isUnsupportedDept || (isError && isFetching)) return <Loading />;
  if (isError) {
    if (isStudentOnlyError(error)) return <StudentOnly />;
    if (errorCode === ERROR_CODE.NO_GRADUATION_REPORT) return <Redirect to="/upload" />;
    if (errorCode === ERROR_CODE.ROADMAP_DEPARTMENT_REQUIRED) {
      return (
        <>
          <StudyTabs />
          <FreshmanDepartmentStart onSelect={(choice) => changeDepartment({ choice, type: 'first' })} />
        </>
      );
    }
    const status = getErrorStatus(error);
    if (!status || status >= 500) {
      return <ServerError error={error} source="roadmap" onRetry={() => refetch()} />;
    }
    return <NotFound error={error} source="roadmap" />;
  }
  return (
    <>
      <StudyTabs />
      <RoadmapBoard roadmap={data} onChangeDepartment={(choice) => changeDepartment({ choice, type: 'change' })} />
    </>
  );
}
