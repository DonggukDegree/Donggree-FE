/** [졸업 판정] 저장된 내 성적표 조회와 진입 오류 처리 */
import Loading from '@/components/common/feedback/loading';
import StudyTabs from '@/components/common/navigation/studyTabs';
import GraduationReport from '@/components/report/graduationReport';
import { ERROR_CODE } from '@/constants/errorCodes';
import useReportSummary from '@/hooks/report/useReportSummary';
import useReportUnavailableNotice from '@/hooks/report/useReportUnavailableNotice';
import useUserReports from '@/hooks/report/useUserReports';
import NotFound from '@/pages/exception/notFound';
import Redirect from '@/routes/redirect';
import { departmentLabel } from '@/utils/department';
import { getErrorCode } from '@/utils/error';

export default function Graduation() {
  const { data, isPending, isError, error } = useReportSummary();
  const { data: reports } = useUserReports();
  const errorCode = isError ? getErrorCode(error) : undefined;
  // 리포트를 판정할 수 없으면(404 GRADUATION404_2) 세부 사유별 안내 후 홈으로 보낸다.
  const isUnsupportedDept = errorCode === ERROR_CODE.NO_REQUIREMENT;
  useReportUnavailableNotice(isUnsupportedDept ? error : null);

  if (isPending) {
    return <Loading />;
  }

  if (isError) {
    // 리포트 없음(404_1)은 업로드로 유도(게이트 우회 등 방어).
    if (errorCode === ERROR_CODE.NO_GRADUATION_REPORT) {
      return <Redirect to="/upload" />;
    }
    // 판정 불가(404_2)는 위 모달을 띄우는 동안 로딩을 보여준다.
    if (isUnsupportedDept) {
      return <Loading />;
    }
    // 그 외 예기치 못한 오류는 NotFound.
    return <NotFound error={error} source="graduation" />;
  }

  const meta = reports?.meta;
  const reportDepartment = meta?.reportDepartment && departmentLabel(meta.reportDepartment, meta.reportTrack);
  return (
    <>
      <StudyTabs />
      <GraduationReport data={data} reportDepartment={reportDepartment} />
    </>
  );
}
