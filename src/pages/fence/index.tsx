/**
 * [울타리치기] 페이지 (/slitherlink)
 * 점을 이어 하나의 울타리 고리를 만드는 슬리더링크 퍼즐. 판은 크기(5·7·10)만 고르고 매번 새로 만든다.
 * 비회원도 끝까지 플레이할 수 있고, 로그인 회원만 스트릭·기록·하루 1회 10P가 쌓인다.
 */
import './fence.css';

import { useEffect } from 'react';

import FenceMark from '@/assets/games/fenceMark.svg?react';
import FenceBoard from '@/components/fence/fenceBoard';
import FenceLoading from '@/components/fence/fenceLoading';
import FenceStopwatch from '@/components/fence/fenceStopwatch';
import useFenceGame from '@/hooks/fence/useFenceGame';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { FENCE_SIZES } from '@/utils/fence/fenceGrid';

const ICON_BUTTON_CLASS =
  'grid h-10 w-10 place-items-center rounded-lg text-(--fence-ink) transition-colors hover:bg-(--fence-surface) aria-[pressed=false]:text-(--fence-muted)';
const TOOL_BUTTON_CLASS =
  'fence-tool inline-flex h-9 items-center gap-1 rounded-full bg-(--fence-surface) px-3 text-sm leading-normal font-bold text-(--fence-ink) disabled:cursor-default disabled:opacity-40';

export default function FencePage() {
  const fence = useFenceGame();
  // 결과 창은 첫 화면 번들에 없으므로, 끝냈을 때 바로 뜨도록 게임을 하는 동안 받아 둔다.
  useEffect(() => {
    import('@/components/fence/fenceResultModal').catch(() => {
      /* 미리 받지 못하면 결과 창을 열 때 다시 받는다. */
    });
  }, []);
  const showHelp = useModalStore((s) => s.openFenceHelp);
  const { game, analysis } = fence;
  const solved = game !== null && game.completedSeconds !== null;
  const sizeIndex = FENCE_SIZES.indexOf(fence.size);

  return (
    <main className="mx-auto flex w-full max-w-130 flex-col gap-4 px-4 pt-6 pb-12 font-pretendard text-coolgray-90">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-heading-3 text-coolgray-90 lg:text-heading-2">
            <FenceMark className="h-8.5 w-8.5 shrink-0 lg:h-10 lg:w-10" aria-hidden="true" />
            울타리치기
          </h1>
          <p className="mt-1 text-body-s text-balance break-keep text-(--fence-muted)">
            점을 이어 하나의 울타리를 완성하는 슬리더링크 퍼즐
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            className={ICON_BUTTON_CLASS}
            aria-label={fence.soundOn ? '소리 끄기' : '소리 켜기'}
            aria-pressed={fence.soundOn}
            onClick={fence.toggleSound}
          >
            <svg
              className="h-5.5 w-5.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" strokeLinejoin="round" />
              {fence.soundOn ? (
                <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" strokeLinecap="round" />
              ) : (
                <path d="m16 9.5 5 5m0-5-5 5" strokeLinecap="round" />
              )}
            </svg>
          </button>
          <button
            type="button"
            className={ICON_BUTTON_CLASS}
            aria-label="게임 방법"
            onClick={() => {
              trackEvent('fence_help_opened');
              showHelp();
            }}
          >
            <svg
              className="h-5.5 w-5.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8" strokeLinecap="round" />
              <circle cx="12" cy="16.8" r=".9" fill="currentColor" stroke="none" />
            </svg>
          </button>
          <button
            type="button"
            className={ICON_BUTTON_CLASS}
            aria-label="내 기록"
            onClick={() => {
              trackEvent('fence_stats_opened');
              fence.showStatistics();
            }}
          >
            <svg
              className="h-5.5 w-5.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M5 20v-6m7 6V5m7 15v-9M3 20h18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <div
        className="relative grid grid-cols-3 rounded-lg bg-(--fence-surface) p-0.75"
        role="radiogroup"
        aria-label="판 크기"
      >
        <span
          className="fence-sizes-thumb"
          style={{ transform: `translateX(${sizeIndex * 100}%)` }}
          aria-hidden="true"
        />
        {FENCE_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            role="radio"
            aria-checked={fence.size === size}
            className="relative z-1 h-9 text-[15px] font-bold text-(--fence-muted) tabular-nums transition-colors duration-200 disabled:cursor-default aria-checked:text-(--fence-ink)"
            disabled={fence.isIssuing}
            onClick={() => fence.selectSize(size)}
          >
            {size}×{size}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        {game ? <FenceStopwatch startedAt={game.startedAt} completedSeconds={game.completedSeconds} /> : <span />}
        <div className="flex gap-1.5">
          <button
            type="button"
            className={TOOL_BUTTON_CLASS}
            onClick={fence.clearAll}
            disabled={!game || solved || !fence.hasMarks}
          >
            <svg
              className="h-4.25 w-4.25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8.5 20H20M4.6 14.6l8.8-8.8a2 2 0 0 1 2.8 0l3 3a2 2 0 0 1 0 2.8L12 18.8a4 4 0 0 1-2.8 1.2H8a4 4 0 0 1-2.8-1.2l-.6-.6a2 2 0 0 1 0-2.8Z" />
              <path d="m9 10 5 5" />
            </svg>
            전체 지우기
          </button>
          <button
            type="button"
            className={TOOL_BUTTON_CLASS}
            onClick={fence.requestHint}
            disabled={!game || solved || fence.isHinting || fence.hintsRemaining <= 0}
            aria-label={`힌트, ${fence.hintsRemaining}번 남음`}
          >
            <svg
              className="h-4.25 w-4.25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path
                d="M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.3 1.1 2.2h5c0-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 3Z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            힌트
            <span className="h-4.5 min-w-4.5 rounded-full bg-(--fence-green) px-1.25 text-center text-xs leading-4.5 text-white">
              {fence.hintsRemaining}
            </span>
          </button>
          <button
            type="button"
            className={TOOL_BUTTON_CLASS}
            onClick={() => fence.newGame()}
            disabled={fence.isIssuing}
          >
            <svg
              className="h-4.25 w-4.25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            새 판
          </button>
        </div>
      </div>

      <div className="relative aspect-square w-full">
        {game && analysis && (
          <FenceBoard
            size={game.puzzle.size}
            clues={game.puzzle.clues}
            state={game.state}
            analysis={analysis}
            hintMark={fence.hintMark}
            solved={solved}
            disabled={solved || fence.isIssuing}
            onBegin={fence.beginStroke}
            onContinue={fence.continueStroke}
            onEnd={fence.endStroke}
          />
        )}
        {fence.isIssuing && <FenceLoading />}
        {fence.issueFailed && !fence.isIssuing && (
          <div className="fence-loading" role="alert">
            <p className="text-body-s text-coolgray-60">판을 만들지 못했어요.</p>
            <button type="button" className="fence-button fence-button--soft" onClick={fence.retry}>
              다시 시도
            </button>
          </div>
        )}
      </div>

      <p className="min-h-5 text-center text-body-s font-bold text-(--fence-green-deep)" aria-live="polite">
        {solved ? '짠! 울타리를 완성했어요.' : (fence.hintMessage ?? '')}
      </p>
    </main>
  );
}
