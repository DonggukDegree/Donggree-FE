/** [올해의 어워즈] 공유 클릭 전에 파일을 준비하고 편집 도중 끝난 이전 작업은 무시 */
import { useEffect, useRef, useState } from 'react';

import stageUrl from '@/assets/awards/stage.webp';
import type { TAwardSlot } from '@/types/awards/TAwards';
import { trackOncePerVisit } from '@/utils/analytics/analytics';
import { reportAwardError } from '@/utils/awards/output';
import { drawPoster } from '@/utils/awards/poster';

// 페이지 안에서 모든 사진이 같은 배경과 글꼴을 공유한다.
async function prepareStage() {
  const stage = new Image();
  stage.src = stageUrl;
  await Promise.all([
    stage.decode(),
    document.fonts.load('700 43px "Heir of Light"'),
    document.fonts.load('400 27px "Heir of Light"'),
  ]);
  return stage;
}

export default function usePoster(slots: TAwardSlot[]) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const assets = useRef<Promise<HTMLImageElement> | null>(null);
  const [result, setResult] = useState<{ slots: TAwardSlot[]; file: File } | null>(null);
  const [failed, setFailed] = useState<TAwardSlot[] | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const fail = () => {
      if (!active) return;
      setFailed(slots);
      reportAwardError('AWARDS_EXPORT');
    };
    async function render(target: HTMLCanvasElement) {
      try {
        assets.current ??= prepareStage();
        const stage = await assets.current;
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
        if (active) assets.current = null;
        fail();
      }
    }
    if (canvas.current) void render(canvas.current);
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
