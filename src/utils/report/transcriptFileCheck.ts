/**
 * [성적표 업로드] 파일 선택·제출 전 검사와 제출 이전 GA 경계 기록
 * 선택창 열기 → 정상 PDF 선택·취소·형식 오류 → 제출 전 검사를 구분한다.
 * 파일명·크기·내용은 GA에 보내지 않고 정해진 단계·이유 코드만 보낸다.
 * 서버 요청 이후의 시작·성공·실패(pdf_upload_start 등)는 useUploadTranscript가 기록한다.
 */
import type { TPdfCheckStage, TPdfInvalidReason } from '@/constants/analytics';
import { trackEvent } from '@/utils/analytics/analytics';

export type TTranscriptFileCheck = 'valid' | TPdfInvalidReason;
export type TTranscriptSelection = 'selected' | 'invalid' | 'cancel';

// 선택 직후에는 기존처럼 형식만 보고, 빈 파일은 제출 단계에서 막는다.
export const checkTranscriptFile = (file: File, stage: TPdfCheckStage): TTranscriptFileCheck => {
  if (file.type !== 'application/pdf') return 'not_pdf';
  if (stage === 'submit' && file.size === 0) return 'empty_file';
  return 'valid';
};

// 검사에 막혀 안내를 띄운 경우. 기존 error_shown(INVALID_PDF)을 유지하고 단계·이유만 덧붙인다.
export const trackInvalidTranscriptFile = (reason: TPdfInvalidReason, stage: TPdfCheckStage) =>
  trackEvent('error_shown', {
    error_source: 'transcript_upload',
    code: 'INVALID_PDF',
    status: 0,
    pdf_check_stage: stage,
    pdf_invalid_reason: reason,
  });

export const trackTranscriptPickerOpen = () => trackEvent('pdf_upload_picker_open');

// 파일 없이 선택창을 닫은 경우. 업로드 실패가 아니므로 실패·오류 이벤트로 기록하지 않는다.
export const trackTranscriptPickerCancel = () => trackEvent('pdf_upload_picker_cancel');

/** 선택창이 닫힌 결과를 판별하고 기록한다. 'selected'일 때만 호출부가 파일을 담는다. */
export const resolveTranscriptSelection = (selected: File | undefined): TTranscriptSelection => {
  if (!selected) {
    trackTranscriptPickerCancel();
    return 'cancel';
  }
  const check = checkTranscriptFile(selected, 'select');
  if (check !== 'valid') {
    trackInvalidTranscriptFile(check, 'select');
    return 'invalid';
  }
  trackEvent('pdf_upload_file_selected');
  return 'selected';
};
