/** [학업 리포트, 수강 로드맵] 졸업 요건으로 판정할 수 없을 때(404 GRADUATION404_2) 사유별 안내 후 홈으로 이동 */
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import Warning from '@/assets/icons/warning.svg?react';
import { useModalStore } from '@/stores/modalStore';
import { buildReportUnavailableNotice } from '@/utils/report/reportUnavailable';

// 성적표 저장은 이미 끝난 상태이므로 업로드 실패가 아닌 판정 불가로 안내한다. 판정할 수 있으면 null을 넘긴다.
export default function useReportUnavailableNotice(error: unknown) {
  const navigate = useNavigate();
  const shown = useRef(false);
  const openAlert = useModalStore((state) => state.openAlert);

  useEffect(() => {
    if (!error) {
      shown.current = false;
      return;
    }
    if (shown.current) return;
    shown.current = true;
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
  }, [error, openAlert, navigate]);
}
