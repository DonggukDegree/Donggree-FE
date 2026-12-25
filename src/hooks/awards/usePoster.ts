/** [올해의 어워즈] 공유 클릭 전에 파일을 준비하고 편집 도중 끝난 이전 작업은 무시 */
import { useEffect, useRef, useState } from 'react';

import stageUrl from '@/assets/awards/stage.webp';
import type { TAwardSlot } from '@/types/awards/TAwards';
import { trackOncePerVisit } from '@/utils/analytics/analytics';
import { reportAwardError } from '@/utils/awards/output';
import { drawPoster } from '@/utils/awards/poster';

export default function usePoster(slots: TAwardSlot[]) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [result, setResult] = useState<{ slots: TAwardSlot[]; file: File } | null>(null);
  const [failed, setFailed] = useState<TAwardSlot[] | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let active = true;
    const stage = new Image();
    const fail = () => {
      if (!active) return;
      setFailed(slots);
      reportAwardError('AWARDS_EXPORT');
    };
    stage.onerror = fail;
    stage.onload = async () => {
      if (!active) return;
      try {
        // 포스터를 처음부터 지정한 굵기로 그리도록 두 글꼴이 준비될 때까지 기다린다.
        await Promise.all([
          document.fonts.load('700 43px "Heir of Light"'),
          document.fonts.load('400 27px "Heir of Light"'),
        ]);
        if (!active) return;
        drawPoster(target, stage, slots);
        if (!slots.every((slot) => slot.name && slot.photo)) return;
        target.toBlob(
          (blob) => {
            if (!active) return;
            if (!blob) return fail();
            setResult({ slots, file: new File([blob], '2026-my-awards.jpg', { type: blob.type }) });
            trackOncePerVisit('awards_completed');
          },
          'image/jpeg',
          0.96,
        );
      } catch {
        fail();
      }
    };
    stage.src = stageUrl;
    return () => {
      active = false;
    };
  }, [slots, retry]);
  return {
    canvas,
    file: result?.slots === slots ? result.file : null,
    failed: failed === slots,
    reload: () => {
      setFailed(null);
      setRetry((n) => n + 1);
    },
  };
}
