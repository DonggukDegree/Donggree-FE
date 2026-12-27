/**
 * [울타리치기] 완성 결과·통계 모달
 * 방금 완성한 판이 있으면 시간·최고 기록을 보여주고, 없으면 통계만 보여준다.
 * 회원은 스트릭·완료 수·크기별 최고 기록을, 비회원은 기록 대신 로그인 유도를 보여준다.
 */
import '@/pages/fence/fence.css';

import { useNavigate } from 'react-router-dom';

import FenceResultActions from '@/components/fence/fenceResultActions';
import useFenceDialog from '@/hooks/fence/useFenceDialog';
import useFenceMember from '@/hooks/fence/useFenceMember';
import useFenceStatistics from '@/hooks/fence/useFenceStatistics';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { markLoginOrigin } from '@/utils/auth/loginOrigin';
import { FENCE_SIZES, formatFenceTime } from '@/utils/fence/fenceGrid';

export default function FenceResultModal() {
  const result = useModalStore((s) => s.fenceResult);
  const onNewGame = useModalStore((s) => s.fenceNewGame);
  const close = useModalStore((s) => s.closeModal);
  const navigate = useNavigate();
  const dialog = useFenceDialog();
  const { memberId, isMember } = useFenceMember();
  const { data: stats } = useFenceStatistics(memberId);

  const login = () => {
    trackEvent('fence_login_click');
    markLoginOrigin('fence');
    close();
    navigate('/login');
  };
  const newGame = () => {
    close();
    onNewGame?.();
  };
  const record = (size: number) => stats?.records.find((r) => r.size === size);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="fence-result-title"
      className="fence-dialog font-pretendard text-body-s backdrop:bg-overlay"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="relative flex flex-col items-center gap-4 px-6 pt-7 pb-6 text-center">
        <button type="button" className="fence-dialog-close absolute top-4 right-4" aria-label="닫기" onClick={close}>
          ×
        </button>
        {result ? (
          <div className="flex w-full flex-col items-center gap-2">
            <span
              className="fence-result-check grid h-14 w-14 place-items-center rounded-full bg-(--fence-green-soft) text-(--fence-green)"
              aria-hidden="true"
            >
              <svg className="h-7.5 w-7.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
                <path d="m6 12.5 4 4 8-9" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
              </svg>
            </span>
            <h2 id="fence-result-title" className="text-heading-4">
              울타리 완성!
            </h2>
            {result.newRecord && <p className="fence-result-record">최고 기록 갱신!</p>}
            <div className="fence-result-figures">
              <div>
                <strong>
                  {result.size}×{result.size}
                </strong>
                <span>판 크기</span>
              </div>
              <div>
                <strong>{formatFenceTime(result.elapsedSeconds)}</strong>
                <span>풀이 시간</span>
              </div>
            </div>
            {result.hintsUsed > 0 && (
              <p className="text-body-xs text-coolgray-60">
                힌트 {result.hintsUsed}회 사용 · 힌트 없이 풀면 최고 기록에 남아요
              </p>
            )}
            {isMember && result.confirmed === null && (
              <p className="text-body-xs text-coolgray-60" role="status">
                기록을 저장하는 중…
              </p>
            )}
            {isMember && result.confirmed === false && (
              <p className="text-body-xs text-alert" role="alert">
                기록을 저장하지 못했어요. 이번 판은 통계에 반영되지 않았어요.
              </p>
            )}
          </div>
        ) : (
          <h2 id="fence-result-title" className="self-center text-heading-5">
            내 기록
          </h2>
        )}

        {isMember ? (
          // 판 크기·풀이 시간보다 덜 눈에 띄도록 작은 글씨의 한 목록으로 묶는다.
          <section className="w-full" aria-label="울타리치기 통계">
            <ul className="fence-stats-list">
              <li>
                <span>
                  <span aria-hidden="true">🔥</span>연속 일수
                </span>
                <strong>{stats ? `${stats.currentStreak}일` : '-'}</strong>
              </li>
              <li>
                <span>
                  <span aria-hidden="true">✅</span>완성한 판
                </span>
                <strong>{stats ? `${stats.totalSolved}판` : '-'}</strong>
              </li>
              {FENCE_SIZES.map((size) => {
                const renewed = result?.size === size && result.newRecord;
                const best = renewed ? result.elapsedSeconds : (record(size)?.bestSeconds ?? null);
                const top = record(size)?.topPercent ?? null;
                return (
                  <li key={size} className={result?.size === size ? 'is-current' : ''}>
                    <span>
                      <span aria-hidden="true">📍</span>
                      {size}×{size} {renewed ? '갱신한 기록' : '최고 기록'}
                    </span>
                    <span className="fence-stats-value">
                      {top !== null && <span className="fence-stats-rank">상위 {top}%</span>}
                      <strong>{best === null ? '–' : formatFenceTime(best)}</strong>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <section className="flex w-full flex-col gap-3 rounded-sm bg-(--fence-panel) p-4" aria-label="로그인 안내">
            <p className="text-body-s text-coolgray-60">
              로그인하면 스트릭과 크기별 최고 기록이 쌓이고,
              <br />
              하루 첫 완성마다 10P가 적립돼요.
            </p>
            <button type="button" className="fence-button fence-button--primary" onClick={login}>
              로그인하고 기록 쌓기
            </button>
          </section>
        )}

        {/* 게임 전에 내 기록만 열어도 새 판·링크 버튼을 두고, 공유는 결과가 있을 때만 쓸 수 있다. */}
        {onNewGame && (
          <FenceResultActions
            result={result}
            streak={isMember ? (stats?.currentStreak ?? null) : null}
            onNewGame={newGame}
          />
        )}
      </div>
    </dialog>
  );
}
