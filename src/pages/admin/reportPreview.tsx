/**
 * [관리자 > PDF 리포트 테스트] 페이지 (/admin/report-preview)
 * 안내 확인과 PDF 업로드 → 사용자와 동일한 리포트 → 다시 하기. 결과가 나오면 안내 대신 파일명과 리포트를 보여준다.
 */
import { useEffect, useRef, useState } from 'react';

import Upload from '@/assets/icons/upload.svg?react';
import ReportPreviewGuide from '@/components/admin/report/reportPreviewGuide';
import Loading from '@/components/common/feedback/loading';
import Button from '@/components/common/inputs/button';
import GraduationReport from '@/components/report/graduationReport';
import TranscriptPreview from '@/components/report/transcriptPreview';
import { ERROR_CODE } from '@/constants/errorCodes';
import { TRANSCRIPT_ERROR_MODAL, UNSUPPORTED_CURRICULUM_MODAL } from '@/constants/report/reportModals';
import useReportPreview from '@/hooks/admin/mutations/useReportPreview';
import { getErrorCode, getErrorMessage } from '@/utils/error';

export default function AdminReportPreview() {
  const [file, setFile] = useState<File | null>(null);
  const [inputVersion, setInputVersion] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data, isPending, error, preview, reset } = useReportPreview();

  // 업로드 카드는 긴 안내 아래에 있어, 결과로 바뀌면 리포트 중간이 보이지 않도록 맨 위로 올린다.
  useEffect(() => {
    if (data) window.scrollTo({ top: 0 });
  }, [data]);

  const clearSelection = () => {
    reset();
    setFile(null);
    setInputVersion((value) => value + 1);
  };

  const restart = () => {
    clearSelection();
    window.scrollTo({ top: 0 });
  };

  const errorCode = getErrorCode(error);
  // 사용자 화면의 모달 문구를 그대로 재사용하되 테스트는 화면 이동 없이 다시 시도할 수 있게 한다.
  const errorContent =
    errorCode === ERROR_CODE.NO_REQUIREMENT
      ? UNSUPPORTED_CURRICULUM_MODAL
      : errorCode
        ? TRANSCRIPT_ERROR_MODAL[errorCode]
        : undefined;

  return (
    <main className="flex-1 bg-primary-30/30 px-10 py-12">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-heading-3 text-coolgray-90">PDF 리포트 테스트</h1>
          <p className="text-body-m text-coolgray-90">
            취득교과목 영역별 분류표 PDF로 학생이 보는 졸업 리포트를 확인합니다.
          </p>
        </div>

        {data ? (
          <>
            <section
              aria-label="확인 중인 PDF"
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-coolgray-10 bg-white p-8 shadow-sm"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-body-s text-coolgray-60">확인 중인 PDF</p>
                <p className="break-all text-body-l text-coolgray-90">{file?.name}</p>
              </div>
              <Button variant="outlined" onClick={restart}>
                다시 하기
              </Button>
            </section>
            <div className="rounded-2xl border border-coolgray-10 bg-white shadow-sm">
              <GraduationReport
                data={data.report}
                preview={{ details: data.details, onRestart: restart, showAdditionalNotice: true }}
              />
            </div>
          </>
        ) : (
          <>
            <ReportPreviewGuide />
            <form
              className="flex flex-col items-center gap-6 rounded-2xl border border-coolgray-10 bg-white p-8 shadow-sm"
              onSubmit={(event) => {
                event.preventDefault();
                if (file && !isPending) preview(file);
              }}
            >
              <h2 id="preview-pdf-label" className="self-start text-heading-5 text-coolgray-90">
                취득교과목 영역별 분류표 PDF 업로드
              </h2>
              <input
                key={inputVersion}
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                disabled={isPending}
                aria-labelledby="preview-pdf-label"
                className="hidden"
                onChange={(event) => {
                  // 선택창을 그냥 닫으면 이미 고른 PDF를 유지한다.
                  const selected = event.target.files?.[0];
                  if (!selected) return;
                  reset();
                  setFile(selected);
                }}
              />
              <div className="flex min-h-72 w-full max-w-160 flex-col items-center justify-center rounded-md border border-coolgray-30">
                {file ? (
                  <div className="flex w-full flex-col items-center gap-3 p-6">
                    {/* 미리보기 실패 상태가 다음 파일로 이어지지 않도록 파일을 고를 때마다 새로 그린다. */}
                    <TranscriptPreview key={`${file.name}-${file.size}-${file.lastModified}`} file={file} />
                    <p aria-live="polite" className="break-all text-center text-body-m text-primary-60">
                      {file.name}
                    </p>
                    {!isPending && (
                      <div className="flex gap-4 text-body-s text-coolgray-60">
                        <button
                          type="button"
                          className="cursor-pointer underline hover:opacity-80"
                          onClick={() => inputRef.current?.click()}
                        >
                          다른 PDF 선택
                        </button>
                        <button
                          type="button"
                          className="cursor-pointer underline hover:opacity-80"
                          onClick={clearSelection}
                        >
                          삭제
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="flex w-full flex-1 cursor-pointer flex-col items-center justify-center gap-6 p-6 hover:opacity-80"
                    onClick={() => inputRef.current?.click()}
                  >
                    <Upload className="h-16 w-16" aria-hidden="true" />
                    <span className="text-body-l text-coolgray-90">눌러서 PDF를 선택해주세요. (5MB 이하)</span>
                  </button>
                )}
              </div>
              {error && (
                <div
                  role="alert"
                  className="flex w-full max-w-160 flex-col gap-2 rounded-md border border-alert p-4 text-body-m text-alert"
                >
                  {errorContent ? (
                    <>
                      <p className="font-bold">{errorContent.title}</p>
                      <p>{errorContent.subtitle}</p>
                      <p className="whitespace-pre-line">{errorContent.description}</p>
                    </>
                  ) : (
                    <p>{getErrorMessage(error) ?? '업로드 중 오류가 발생했습니다.'}</p>
                  )}
                </div>
              )}
              {isPending && <Loading variant="inline" />}
              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  type="submit"
                  variant={!file || isPending ? 'disabled' : 'primary'}
                  disabled={!file || isPending}
                >
                  {isPending ? '리포트 생성 중' : '리포트 보기'}
                </Button>
                {isPending && (
                  <Button type="button" variant="outlined" onClick={clearSelection}>
                    취소
                  </Button>
                )}
              </div>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
