/** [성적표 업로드] 선택창 열기·정상 선택·형식 오류·취소·제출 전 검사의 GA 경계 구분 검증 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  checkTranscriptFile,
  resolveTranscriptSelection,
  trackInvalidTranscriptFile,
  trackTranscriptPickerOpen,
} from '@/utils/report/transcriptFileCheck';

// 실제 gtag·GA로 보내지 않도록 공용 발송 함수를 가로챈다.
const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }));
vi.mock('@/utils/analytics/analytics', () => ({ trackEvent }));

const pdf = new File(['%PDF-1.7'], '성적표_홍길동.pdf', { type: 'application/pdf' });
const emptyPdf = new File([], 'empty.pdf', { type: 'application/pdf' });
const image = new File(['png'], 'capture.png', { type: 'image/png' });
const names = () => trackEvent.mock.calls.map(([name]) => name);
const FAILURE_EVENTS = ['pdf_upload_failure', 'error_shown', 'pdf_upload_start'];

describe('성적표 파일 선택 경계', () => {
  beforeEach(() => trackEvent.mockClear());

  it('선택창 열기 한 번에 이벤트 한 번', () => {
    trackTranscriptPickerOpen();
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('pdf_upload_picker_open');
  });

  it('정상 PDF 선택은 선택 완료만 기록하고 파일 정보는 보내지 않음', () => {
    expect(resolveTranscriptSelection(pdf)).toBe('selected');
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('pdf_upload_file_selected');
  });

  it('PDF가 아닌 파일은 선택 단계 형식 오류로 기존 INVALID_PDF 안내에 단계·이유만 덧붙임', () => {
    expect(resolveTranscriptSelection(image)).toBe('invalid');
    expect(names()).toEqual(['error_shown']);
    expect(trackEvent).toHaveBeenCalledWith('error_shown', {
      error_source: 'transcript_upload',
      code: 'INVALID_PDF',
      status: 0,
      pdf_check_stage: 'select',
      pdf_invalid_reason: 'not_pdf',
    });
  });

  it('파일 없이 닫으면 취소로만 기록하고 업로드 실패·오류로 남기지 않음', () => {
    expect(resolveTranscriptSelection(undefined)).toBe('cancel');
    expect(names()).toEqual(['pdf_upload_picker_cancel']);
    expect(names().some((name) => FAILURE_EVENTS.includes(name))).toBe(false);
  });

  it('선택 단계는 기존처럼 형식만 보고 빈 파일은 제출 단계에서 막음', () => {
    expect(checkTranscriptFile(emptyPdf, 'select')).toBe('valid');
    expect(checkTranscriptFile(emptyPdf, 'submit')).toBe('empty_file');
    expect(checkTranscriptFile(image, 'submit')).toBe('not_pdf');
    expect(checkTranscriptFile(pdf, 'submit')).toBe('valid');
  });

  it('제출 전 검증 차단은 선택 단계 형식 오류와 단계로 구분됨', () => {
    trackInvalidTranscriptFile('empty_file', 'submit');
    expect(trackEvent).toHaveBeenCalledWith(
      'error_shown',
      expect.objectContaining({ pdf_check_stage: 'submit', pdf_invalid_reason: 'empty_file' }),
    );
  });
});
