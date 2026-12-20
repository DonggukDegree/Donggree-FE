/** [성적표 업로드] 제출 시도별 시작·저장 결과와 사용자 오류 안내 */
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { putTranscript } from '@/apis/report/report';
import Warning from '@/assets/icons/warning.svg?react';
import type { TTranscriptNoticeParams } from '@/constants/analytics';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { TRANSCRIPT_ERROR_MODAL, TRANSCRIPT_SERVER_ERROR_MODAL } from '@/constants/report/reportModals';
import { useCoreMutation } from '@/hooks/customQuery';
import { useModalStore } from '@/stores/modalStore';
import { createAttemptId, getAnalyticsIdentityGeneration, trackEvent } from '@/utils/analytics/analytics';
import { analyticsError, trackErrorShown } from '@/utils/analytics/analyticsError';
import { getErrorCode, getErrorMessage, getErrorStatus } from '@/utils/error';
import { checkTranscriptFile, trackInvalidTranscriptFile } from '@/utils/report/transcriptFileCheck';
import { buildTranscriptUploadNotice } from '@/utils/report/transcriptUploadNotice';

type TSubmission = { file: File; attemptId: string; generation: number };
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
const CLOUDFLARE_RAY = /^[a-f0-9]{16}-[A-Z]{3}$/u;

const uploadFailureDescription = (description: string, attemptId: string, error: unknown) => {
  const headers = isAxiosError(error) ? error.response?.headers : undefined;
  const requestId = headers?.['x-request-id'];
  const rayId = headers?.['cf-ray'];
  const details = [
    UUID.test(attemptId) && `제출 ID ${attemptId}`,
    typeof requestId === 'string' && UUID.test(requestId) && `서버 요청 ID ${requestId}`,
    typeof rayId === 'string' && CLOUDFLARE_RAY.test(rayId) && `Cloudflare Ray ID ${rayId}`,
  ].filter(Boolean);
  return [description, ...details].join('\n');
};

export default function useUploadTranscript() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const openAlert = useModalStore((state) => state.openAlert);
  const submitting = useRef(false);
  const mutation = useCoreMutation(({ file, attemptId }: TSubmission) => putTranscript(file, attemptId), {
    retry: false,
    onSuccess: (data, { attemptId, generation }) => {
      // PDF 저장 성공은 졸업 리포트 표시 성공과 별개의 행동이다.
      const { creditGap } = data.result;
      if (generation !== getAnalyticsIdentityGeneration()) return;
      trackEvent('pdf_upload', {
        attempt_id: attemptId,
        credit_gap: creditGap,
        credit_gap_ok: creditGap === 0,
        grade_review_count: data.result.gradeReviewCourses?.length ?? 0,
      });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.GET_USER_REPORTS });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.REPORTS_ROOT });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.GET_USER_INFO });
      const modal = buildTranscriptUploadNotice(data.result);
      if (!modal) {
        navigate('/graduation');
        return;
      }
      const noticeReason =
        creditGap !== 0 ? (data.result.gradeReviewCourses?.length ? 'both' : 'credit_gap') : 'grade_review';
      const analyticsNotice: TTranscriptNoticeParams = {
        attempt_id: attemptId,
        notice_reason: noticeReason,
        credit_gap: creditGap,
        grade_review_count: data.result.gradeReviewCourses?.length ?? 0,
      };
      openAlert({
        analyticsNotice,
        icon: Warning,
        title: modal.title,
        subtitle: modal.subtitle,
        description: modal.description,
        buttonText: '학업정보 수정',
        buttonVariant: 'primary',
        onConfirm: () => {
          trackEvent('transcript_notice_confirm', analyticsNotice);
          navigate('/my-page/academic-records');
        },
      });
    },
    onError: (error, { attemptId, generation }) => {
      if (generation !== getAnalyticsIdentityGeneration()) return;
      trackEvent('pdf_upload_failure', { attempt_id: attemptId, ...analyticsError('transcript_upload', error) });
      const status = getErrorStatus(error);
      const code = getErrorCode(error);
      if (status === 404) {
        navigate('/404', { replace: true, state: { analyticsError: analyticsError('transcript_upload', error) } });
        return;
      }
      // 서버 오류·응답 없음은 파일 문제가 아니므로 업로드 화면과 선택한 파일을 유지한 채 다시 시도를 안내한다.
      const serverFailure = !status || status >= 500;
      const modal = serverFailure ? TRANSCRIPT_SERVER_ERROR_MODAL : code ? TRANSCRIPT_ERROR_MODAL[code] : undefined;
      if (modal) {
        openAlert({
          icon: Warning,
          title: modal.title,
          subtitle: modal.subtitle,
          description: serverFailure
            ? uploadFailureDescription(modal.description, attemptId, error)
            : modal.description,
          buttonText: '닫기',
          buttonVariant: 'primary',
          analyticsError: analyticsError('transcript_upload', error),
        });
        return;
      }
      toast.error(getErrorMessage(error) ?? '업로드 중 오류가 발생했습니다.');
      trackErrorShown('transcript_upload', error);
    },
    onSettled: () => {
      submitting.current = false;
    },
  });
  const mutate = (file: File) => {
    // React가 비활성 버튼을 다시 그리기 전의 이중 클릭도 차단한다.
    if (submitting.current) return;
    const check = checkTranscriptFile(file, 'submit');
    if (check !== 'valid') {
      toast.error('내용이 있는 PDF 파일을 선택해주세요.');
      trackInvalidTranscriptFile(check, 'submit');
      return;
    }
    submitting.current = true;
    const attemptId = createAttemptId();
    trackEvent('pdf_upload_start', { attempt_id: attemptId });
    mutation.mutate({ file, attemptId, generation: getAnalyticsIdentityGeneration() });
  };
  return { mutate, isPending: mutation.isPending };
}
