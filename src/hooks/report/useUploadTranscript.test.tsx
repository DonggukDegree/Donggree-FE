/** [성적표 업로드] 제출 시도 ID 연결·제출 전 검증·실패 코드별 안내 검증 */
import { AxiosError, AxiosHeaders } from 'axios';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  OWNER_MISMATCH_MODAL,
  PDF_FORMAT_INVALID_MODAL,
  TRANSCRIPT_SERVER_ERROR_MODAL,
} from '@/constants/report/reportModals';
import useUploadTranscript from '@/hooks/report/useUploadTranscript';
import { useModalStore } from '@/stores/modalStore';

const mocks = vi.hoisted(() => ({
  trackEvent: vi.fn(),
  navigate: vi.fn(),
  mutate: vi.fn(),
  putTranscript: vi.fn(),
  mutationFn: null as null | ((variables: { file: File; attemptId: string }) => unknown),
  toastError: vi.fn(),
  options: null as null | {
    onSuccess: (data: unknown, variables: { attemptId: string; generation: number }) => void;
    onError: (error: unknown, variables: { attemptId: string; generation: number }) => void;
    onSettled: () => void;
  },
  attempt: 0,
}));

// 실제 gtag·GA로 보내지 않도록 발송 함수를 가로채고, 시도 ID는 순서대로 만든다.
vi.mock('@/utils/analytics/analytics', () => ({
  trackEvent: mocks.trackEvent,
  trackOncePerVisit: mocks.trackEvent,
  getAnalyticsIdentityGeneration: () => 0,
  createAttemptId: () => `d5ee0030-30c8-44c4-9bff-${(++mocks.attempt).toString().padStart(12, '0')}`,
}));
vi.mock('@/apis/report/report', () => ({ putTranscript: mocks.putTranscript }));
vi.mock('@/hooks/customQuery', () => ({
  useCoreMutation: (fn: typeof mocks.mutationFn, options: typeof mocks.options) => {
    mocks.mutationFn = fn;
    mocks.options = options;
    return { mutate: mocks.mutate, isPending: false };
  },
}));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('sonner', () => ({ toast: { error: mocks.toastError } }));

const pdf = new File(['%PDF-1.7'], 'transcript.pdf', { type: 'application/pdf' });
const emptyPdf = new File([], 'empty.pdf', { type: 'application/pdf' });

// 훅은 렌더 안에서만 호출할 수 있어 서버 렌더로 한 번 그리고 반환값을 꺼낸다.
const renderUpload = () => {
  let upload: ReturnType<typeof useUploadTranscript> | undefined;
  function Probe() {
    upload = useUploadTranscript();
    return null;
  }
  renderToStaticMarkup(<Probe />);
  if (!upload) throw new Error('훅이 렌더되지 않음');
  return upload;
};
const responseError = (status: number, code?: string, responseHeaders?: Record<string, string>) => {
  const headers = new AxiosHeaders(responseHeaders);
  return new AxiosError('failed', String(status), { headers }, null, {
    status,
    statusText: '',
    headers,
    config: { headers },
    data: code ? { isSuccess: false, code, message: '서버 메시지', result: null } : '<html>Bad Gateway</html>',
  });
};
const calls = (name: string) => mocks.trackEvent.mock.calls.filter(([event]) => event === name).map(([, p]) => p);
const lastSubmission = () => mocks.mutate.mock.calls.at(-1)?.[0] as { attemptId: string; generation: number };

describe('성적표 제출 시도', () => {
  beforeEach(() => {
    mocks.trackEvent.mockClear();
    mocks.navigate.mockClear();
    mocks.mutate.mockClear();
    mocks.toastError.mockClear();
    mocks.attempt = 0;
    mocks.putTranscript.mockClear();
    useModalStore.getState().closeModal();
  });

  it('GA 제출 시작과 업로드 HTTP 요청에 같은 제출 ID를 전달한다', () => {
    renderUpload().mutate(pdf);
    const { attemptId } = lastSubmission();
    mocks.mutationFn?.({ file: pdf, attemptId });
    expect(mocks.putTranscript).toHaveBeenCalledWith(pdf, attemptId);
    expect(calls('pdf_upload_start')).toEqual([{ attempt_id: attemptId }]);
  });

  it('실패 후 재시도해도 시도마다 start·실패·성공이 같은 시도 ID로 연결됨', () => {
    const upload = renderUpload();
    upload.mutate(pdf);
    const first = lastSubmission();
    mocks.options?.onError(responseError(400, 'TRANSCRIPT400_1'), first);
    mocks.options?.onSettled();

    upload.mutate(pdf);
    const second = lastSubmission();
    mocks.options?.onSuccess(
      { result: { totalCredits: 3, recordedCredits: 3, creditGap: 0, gradeReviewCourses: [] } },
      second,
    );

    expect(first.attemptId).not.toBe(second.attemptId);
    expect(calls('pdf_upload_start')).toEqual([{ attempt_id: first.attemptId }, { attempt_id: second.attemptId }]);
    expect(calls('pdf_upload_failure')).toEqual([expect.objectContaining({ attempt_id: first.attemptId })]);
    expect(calls('pdf_upload')).toEqual([expect.objectContaining({ attempt_id: second.attemptId })]);
  });

  it('처리 중에는 중복 제출을 막아 시도 ID를 새로 만들지 않음', () => {
    const upload = renderUpload();
    upload.mutate(pdf);
    upload.mutate(pdf);
    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(calls('pdf_upload_start')).toHaveLength(1);
  });

  it('빈 파일은 제출 전 검증에서 막고 서버 요청·시작 이벤트를 남기지 않음', () => {
    renderUpload().mutate(emptyPdf);
    expect(mocks.mutate).not.toHaveBeenCalled();
    expect(calls('pdf_upload_start')).toHaveLength(0);
    expect(calls('error_shown')).toEqual([
      expect.objectContaining({ code: 'INVALID_PDF', pdf_check_stage: 'submit', pdf_invalid_reason: 'empty_file' }),
    ]);
  });
});

describe('성적표 실패 코드별 안내', () => {
  beforeEach(() => {
    mocks.navigate.mockClear();
    mocks.toastError.mockClear();
    useModalStore.getState().closeModal();
  });
  const fail = (error: unknown) => {
    const upload = renderUpload();
    upload.mutate(pdf);
    mocks.options?.onError(error, lastSubmission());
    mocks.options?.onSettled();
    return useModalStore.getState().alertContent;
  };

  it('USER403_1은 재로그인이 아닌 소유자 불일치 안내', () => {
    const alert = fail(responseError(403, 'USER403_1'));
    expect(alert?.title).toBe(OWNER_MISMATCH_MODAL.title);
    expect(alert?.analyticsError).toMatchObject({ code: 'USER403_1', status: 403 });
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('TRANSCRIPT400_1은 파일 형식 안내', () => {
    expect(fail(responseError(400, 'TRANSCRIPT400_1'))?.title).toBe(PDF_FORMAT_INVALID_MODAL.title);
  });

  it.each([
    ['COMMON500_1', responseError(500, 'COMMON500_1'), 'COMMON500_1', 500],
    ['프록시 502', responseError(502), 'UNKNOWN_ERROR', 502],
    ['응답 없음', new AxiosError('Network Error', 'ERR_NETWORK'), 'NETWORK_ERROR', 0],
  ])('%s는 404 화면으로 보내지 않고 업로드 화면에서 다시 시도 안내', (_, error, code, status) => {
    const alert = fail(error);
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(alert?.title).toBe(TRANSCRIPT_SERVER_ERROR_MODAL.title);
    expect(alert?.analyticsError).toMatchObject({ error_source: 'transcript_upload', code, status });
  });

  it('게이트웨이 오류의 Ray ID는 문의 안내에만 표시하며 서버 헤더 원문을 노출하지 않는다', () => {
    const ray = 'ade34e4b1aef4296-ICN';
    const alert = fail(responseError(502, undefined, { 'cf-ray': ray, 'x-request-id': 'INVALID_HEADER' }));
    expect(alert?.description).toContain(`제출 ID ${lastSubmission().attemptId}`);
    expect(alert?.description).toContain(`Cloudflare Ray ID ${ray}`);
    expect(alert?.description).not.toContain('INVALID_HEADER');
    expect(calls('pdf_upload_failure').at(-1)).toEqual({
      attempt_id: lastSubmission().attemptId,
      error_source: 'transcript_upload',
      code: 'UNKNOWN_ERROR',
      status: 502,
    });
  });

  it('서버 500의 유효한 응답 요청 ID는 문의 안내에 표시한다', () => {
    const requestId = '287d56da-349c-4cfc-bf46-097b7e31937e';
    const alert = fail(responseError(500, 'COMMON500_1', { 'x-request-id': requestId }));
    expect(alert?.description).toContain(`서버 요청 ID ${requestId}`);
  });

  it('404는 기존처럼 NotFound로 이동', () => {
    fail(responseError(404, 'USER404_1'));
    expect(mocks.navigate).toHaveBeenCalledWith('/404', expect.objectContaining({ replace: true }));
  });
});
