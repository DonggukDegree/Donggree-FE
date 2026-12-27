/**
 * [울타리치기] 결과 창 하단 버튼
 * 새 판 시작(넓게)과 게임 링크 복사·내 기록 공유(정사각형 두 칸).
 * 공유는 휴대폰이면 기기 공유 화면으로, PC면 결과 텍스트 복사로 보낸다. 완성한 판이 없으면 공유는 비활성이다.
 */
import { toast } from 'sonner';

import type { IFenceResultContent } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { fenceShareText } from '@/utils/fence/fenceShare';
import { shareText } from '@/utils/share/shareText';

type TProps = {
  result: IFenceResultContent | null;
  streak: number | null; // 비회원은 null
  onNewGame: () => void;
};

const gameUrl = () => new URL('/slitherlink', window.location.origin).href;

export default function FenceResultActions({ result, streak, onNewGame }: TProps) {
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(gameUrl());
      toast.success('게임 링크를 복사했어요.');
      trackEvent('fence_link_copied');
    } catch {
      toast.error('복사하지 못했어요. 잠시 후 다시 시도해주세요.');
    }
  };

  const share = async () => {
    if (!result) return;
    const outcome = await shareText(
      fenceShareText({
        size: result.size,
        elapsedSeconds: result.elapsedSeconds,
        hintsUsed: result.hintsUsed,
        newRecord: result.newRecord,
        streak,
        date: new Date(),
        url: gameUrl(),
      }),
    );
    if (outcome === 'copied') toast.success('내 기록을 복사했어요.');
    if (outcome === 'failed') toast.error('공유하지 못했어요. 잠시 후 다시 시도해주세요.');
    if (outcome === 'shared' || outcome === 'copied') trackEvent('fence_shared', { fence_size: result.size });
  };

  return (
    <div className="grid w-full grid-cols-[3fr_1fr_1fr] gap-2">
      <button type="button" className="fence-button fence-button--primary" onClick={onNewGame}>
        새 판 시작
      </button>
      <button type="button" className="fence-square-button" aria-label="게임 링크 복사" onClick={() => void copyLink()}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path
            d="m10 13 4-4M8.8 15.2l-1.1 1.1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m.6 1.4 1.1-1.1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0"
            transform="translate(1 0)"
          />
        </svg>
      </button>
      <button
        type="button"
        className="fence-square-button"
        aria-label="내 기록 공유하기"
        disabled={!result}
        onClick={() => void share()}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3.5v11M8 7.5l4-4 4 4" />
          <path d="M8.5 10.5H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6.5a2 2 0 0 0-2-2h-1.5" />
        </svg>
      </button>
    </div>
  );
}
