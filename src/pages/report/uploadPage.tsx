/**
 * [성적표 업로드] 페이지 (/upload)
 * '취득교과목 영역별 분류표' PDF를 올려 학업 리포트를 만드는 화면.
 * 성적표가 없는 회원은 ReportGate가 이리로 보낸다. 업로드 성공/실패 후의 안내와 이동은
 * useUploadTranscript가 담당한다. (학점 정합성 안내 모달 · 에러 모달 등)
 */
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import Inbox from '@/assets/icons/inbox.svg?react';
import Upload from '@/assets/icons/upload.svg?react';
import uploadInfo1 from '@/assets/upload/uploadInfo1.svg';
import uploadInfo2 from '@/assets/upload/uploadInfo2.svg';
import uploadInfo3 from '@/assets/upload/uploadInfo3.svg';
import Button from '@/components/common/inputs/button';
import StudyShortcuts from '@/components/common/navigation/studyShortcuts';
import PageIcon from '@/components/common/pageIcon';
import TranscriptPreview from '@/components/report/transcriptPreview';
import { NDRIMS_URL } from '@/constants/links';
import useUploadTranscript from '@/hooks/report/useUploadTranscript';
import { trackEvent } from '@/utils/analytics/analytics';
import {
  resolveTranscriptSelection,
  trackTranscriptPickerCancel,
  trackTranscriptPickerOpen,
} from '@/utils/report/transcriptFileCheck';

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const guideRef = useRef<HTMLHeadingElement | null>(null);
  const { mutate: uploadTranscript, isPending } = useUploadTranscript();

  // '졸업 판정 시작' 클릭 핸들러.
  // 파일이 없으면 버튼이 비활성화되므로 이 핸들러는 파일이 있을 때만 호출된다.
  // (아래 null 가드는 타입 안전을 위한 방어 코드)
  const handleSubmit = () => {
    if (!file) return;
    uploadTranscript(file);
  };

  const handleGuideClick = () => {
    trackEvent('pdf_upload_guide_click');
    guideRef.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    });
  };

  // 고른 파일을 지운 경우. 제출까지 가지 않은 이유를 선택창 취소와 구분한다.
  const handleFileRemove = () => {
    trackEvent('pdf_upload_file_remove');
    setFile(null);
  };

  return (
    <>
      <StudyShortcuts />
      <div className="page-body w-full flex flex-col items-center justify-center gap-10 lg:gap-20 p-6 lg:p-20 text-coolgray-90">
        <div className="page-heading flex flex-col items-center gap-6 lg:gap-8">
          <Inbox className="w-10 h-10 lg:w-20 lg:h-20 shrink-0" />
          <p className="page-title text-heading-4 lg:text-heading-2">
            <PageIcon name="pdf-upload" />
            PDF 업로드
          </p>
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-heading-6 lg:text-heading-4 redesign:break-keep">
              취득교과목 영역별 분류표 PDF를 업로드해주세요
            </p>
            <p className="text-body-s lg:text-heading-5 redesign:hidden">
              최초 1번만 업로드하면 재업로드 없이 졸업 판정이 가능합니다.
            </p>
          </div>
        </div>
        {/* 다운로드 안내를 다 내리지 않아도 바로 올릴 수 있도록 업로드 영역을 안내보다 먼저 둔다. */}
        <div className="fill w-full lg:w-auto flex flex-col items-center gap-10 redesign:gap-5 lg:gap-12.5">
          <div className="fill w-full lg:w-auto flex flex-col items-center gap-6 redesign:gap-4 lg:gap-8">
            <div className="fill w-full lg:w-fit flex flex-col gap-6 lg:gap-8">
              <div className="grid grid-cols-2 gap-3 lg:gap-4">
                {/* 새 탭 링크라 공용 Button 대신 a를 쓰고, 모양은 Button의 outlined와 맞춘다. */}
                <a
                  href={NDRIMS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('pdf_upload_ndrims_click')}
                  className="px-2 lg:px-15 py-4 max-lg:py-3.5 rounded-sm redesign:rounded-xl text-button-s whitespace-nowrap flex items-center justify-center bg-white border border-primary-60 text-primary-60 hover:cursor-pointer hover:opacity-90"
                >
                  nDRIMS 바로가기 ↗
                </a>
                <Button type="button" className="lg:px-15! whitespace-nowrap" onClick={handleGuideClick}>
                  다운로드 방법
                </Button>
              </div>
              {/* 박스 폭은 위 두 버튼을 합친 폭에 맞춘다. w-0 min-w-full은 긴 파일명이 이 폭을 늘리지 못하게 해, 고르기 전후 크기가 같다. */}
              <div className="w-0 min-w-full surface-dashed min-h-64 lg:min-h-89 rounded-md border border-coolgray-30 flex flex-col items-center justify-center">
                {file ? (
                  <div className="w-full flex flex-col items-center gap-3 p-3">
                    <TranscriptPreview file={file} />
                    <div className="flex w-full flex-col items-center gap-1">
                      {/* 긴 파일명이 좁은 화면에서 박스를 뚫지 않도록 강제 줄바꿈한다. */}
                      <p className="text-body-s text-primary-60 text-center break-all">{file.name}</p>
                      <p className="text-body-s text-primary-60">업로드 완료</p>
                      <button
                        type="button"
                        className="text-body-s text-coolgray-60 underline cursor-pointer hover:opacity-80"
                        onClick={handleFileRemove}
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <input
                      ref={(input) => {
                        fileInputRef.current = input;
                        if (!input) return;
                        // 파일 없이 선택창을 닫으면 change 대신 cancel이 온다. 지원하지 않는 브라우저에서는 기록되지 않는다.
                        input.addEventListener('cancel', trackTranscriptPickerCancel);
                        return () => {
                          input.removeEventListener('cancel', trackTranscriptPickerCancel);
                          fileInputRef.current = null;
                        };
                      }}
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const selected = e.target.files?.[0];
                        const selection = resolveTranscriptSelection(selected);
                        if (selection === 'selected' && selected) setFile(selected);
                        if (selection === 'invalid') toast.error('PDF 파일만 업로드할 수 있습니다.');
                        e.target.value = '';
                      }}
                    />
                    {/* 아이콘만이 아니라 박스 전체를 누를 수 있게 한다. */}
                    <button
                      type="button"
                      className="w-full flex-1 flex flex-col items-center justify-center gap-6 lg:gap-8 cursor-pointer hover:opacity-80"
                      onClick={() => {
                        trackTranscriptPickerOpen();
                        fileInputRef.current?.click();
                      }}
                    >
                      <span className="p-4">
                        <Upload className="w-12 h-12 lg:w-24 lg:h-24" aria-hidden="true" />
                      </span>
                      <span className="text-body-s lg:text-body-l max-lg:px-4">
                        다운로드 받은 최신 PDF를 업로드해주세요.
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>
            <p className="text-body-s lg:text-body-l text-coolgray-60 redesign:text-coolgray-90 max-lg:text-center redesign:text-left redesign:text-body-s">
              동그리는 PDF에서 졸업 판정에 필요하지 않은 정보를 수집하지 않으며, 파일을 저장하지 않습니다.
            </p>
          </div>
          <Button
            className="px-15! max-w-full"
            variant={file && !isPending ? 'primary' : 'disabled'}
            disabled={!file || isPending}
            onClick={handleSubmit}
          >
            {isPending ? '판정 중...' : '졸업 판정 시작'}
          </Button>
        </div>
        {/* 업로드 영역과 안내가 나뉘어 보이도록 위 여백을 더 둔다. scroll-mt는 고정된 상단 메뉴에 제목이 가리지 않게 한다. */}
        <h2 ref={guideRef} className="mt-10 lg:mt-20 scroll-mt-24 lg:scroll-mt-32 text-heading-5 lg:text-heading-3">
          다운로드 방법
        </h2>
        {/*
        안내 3블록. PC는 이미지와 설명이 좌우로 붙지만, 모바일에서는 600px짜리 안내 이미지가
        가로로 들어가지 않으므로 세로로 쌓고 이미지 폭을 컨테이너에 맞춘다.
      */}
        <div className="surface guide-card w-full lg:w-auto flex flex-col lg:flex-row items-center gap-6 lg:gap-20">
          <img
            loading="lazy"
            decoding="async"
            width={600}
            height={360}
            src={uploadInfo1}
            alt="nDRIMS 취득학점확인서 조회 메뉴 위치"
            className="w-full lg:w-150 h-auto lg:h-90"
          />
          <div className="flex flex-col gap-3 lg:gap-12">
            <p className="text-heading-6 lg:text-heading-3">{`nDRIMS > 졸업 > 취득학점확인서 조회`}</p>
            <p className="text-body-s lg:text-body-l">{`또는 메뉴 바 상단 검색 > ‘취득학점확인서조회’ 검색`}</p>
          </div>
        </div>
        {/*
        두 번째 블록만 PC에서 텍스트가 왼쪽에 온다. 모바일 세로 스택에서 다른 블록과 순서가 어긋나지 않도록
        DOM은 '이미지 → 텍스트'로 통일하고, PC에서만 flex-row-reverse로 되돌려 좌우 배치를 유지한다.
      */}
        <div className="surface guide-card w-full lg:w-auto flex flex-col lg:flex-row-reverse items-center gap-6 lg:gap-20">
          <img
            loading="lazy"
            decoding="async"
            width={600}
            height={360}
            src={uploadInfo2}
            alt="F학점 제외 체크 해제 후 조회하는 화면"
            className="w-full lg:w-150 h-auto lg:h-90"
          />
          <div className="flex flex-col gap-3 lg:gap-12">
            <p className="text-heading-6 lg:text-heading-3">F학점 포함 후 조회하여 PDF 확인</p>
            <div className="flex flex-col text-body-s lg:text-body-l">
              <p className="font-bold">기본 설정에서 F학점제외만 체크박스 해제</p>
              <p>(수강신청 포함 X, 학수번호 포함 O, F학점제외 X)</p>
              <p>신청년도 및 학기가 최신 학기인지 확인</p>
            </div>
          </div>
        </div>
        <div className="surface guide-card w-full lg:w-auto flex flex-col lg:flex-row items-center gap-6 lg:gap-20">
          <img
            loading="lazy"
            decoding="async"
            width={600}
            height={360}
            src={uploadInfo3}
            alt="PDF 뷰어에서 저장 버튼을 눌러 내려받는 화면"
            className="w-full lg:w-150 h-auto"
          />
          <div className="flex flex-col gap-3 lg:gap-12">
            <p className="text-heading-6 lg:text-heading-3">PDF 업로드</p>
            <div className="flex flex-col text-body-s lg:text-body-l">
              {/* 모바일에서 한 줄이 폭을 다 채우면 이 블록만 왼쪽에 붙어 보여, 줄을 나눠 다른 블록처럼 가운데에 둔다. */}
              <p>
                <span className="max-lg:block">뷰어 왼쪽의 저장 버튼을 누르고 뜨는 팝업에서 </span>
                <span className="max-lg:block">변경 사항 없이 확인을 선택하면</span>
              </p>
              <p>내 기기에 다운로드된 파일 확인 가능</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
