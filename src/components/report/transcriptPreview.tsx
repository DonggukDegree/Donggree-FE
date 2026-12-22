/**
 * [성적표 업로드] 고른 PDF 첫 장 미리보기
 * 맞는 파일을 골랐는지 제출 전에 확인하는 용도다. 그리지 못해도 업로드에는 영향이 없어 미리보기만 숨긴다.
 */
import { useEffect, useRef, useState } from 'react';

import { renderPdfFirstPage } from '@/utils/report/renderPdfFirstPage';

export default function TranscriptPreview({ file }: { file: File }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const controller = new AbortController();
    renderPdfFirstPage(file, canvas, controller.signal).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [file]);

  if (failed) return null;
  // 그리는 동안 화면이 밀리지 않도록 성적표와 같은 가로 A4 비율로 자리를 먼저 잡아 둔다.
  return (
    <div className="w-44 lg:w-80 aspect-[297/210] shrink-0 flex items-center justify-center overflow-hidden border border-coolgray-20 bg-coolgray-10">
      <canvas
        ref={canvasRef}
        width={0}
        height={0}
        role="img"
        aria-label="선택한 PDF 첫 장 미리보기"
        className="max-w-full max-h-full"
      />
    </div>
  );
}
