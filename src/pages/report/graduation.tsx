/** [졸업 판정] 저장된 내 성적표 조회와 진입 오류 처리 */
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import Warning from '@/assets/icons/warning.svg?react';
import Loading from '@/components/common/feedback/loading';
import GraduationReport from '@/components/report/graduationReport';
import { ERROR_CODE } from '@/constants/errorCodes';
import useReportSummary from '@/hooks/report/useReportSummary';
import NotFound from '@/pages/exception/notFound';
import Redirect from '@/routes/redirect';
import { useModalStore } from '@/stores/modalStore';
import { getErrorCode } from '@/utils/error';
import { buildReportUnavailableNotice } from '@/utils/report/reportUnavailable';

export default function Graduation() {
  const navigate = useNavigate();
  const shownUnsupported = useRef(false);
  const openAlert = useModalStore((state) => state.openAlert);
  const { data, isPending, isError, error } = useReportSummary();
  const errorCode = isError ? getErrorCode(error) : undefined;
  // 리포트를 판정할 수 없으면(404 GRADUATION404_2) 세부 사유별 안내 후 홈으로 보낸다.
  // 성적표 저장은 이미 끝난 상태이므로 업로드 실패가 아닌 판정 불가로 안내한다.
  const isUnsupportedDept = errorCode === ERROR_CODE.NO_REQUIREMENT;
  useEffect(() => {
    if (!isUnsupportedDept) {
      shownUnsupported.current = false;
      return;
    }
    if (shownUnsupported.current) return;
    shownUnsupported.current = true;
    // 리포트를 못 보는 이탈 지점을 사유(학과 미식별·요건 없음)와 함께 집계한다. 이전 서버 응답은 사유 없이 기록한다.
    const { modal, analyticsError } = buildReportUnavailableNotice(error);
    openAlert({
      analyticsError,
      icon: Warning,
      title: modal.title,
      subtitle: modal.subtitle,
      description: modal.description,
      buttonText: '닫기',
      buttonVariant: 'primary',
      onConfirm: () => navigate('/'),
    });
  }, [isUnsupportedDept, openAlert, navigate, error]);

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

  return <GraduationReport data={data} />;
}
