/**
 * [울타리치기] 완성 결과·통계 모달
 * 방금 완성한 판이 있으면 시간·최고 기록을 보여주고, 없으면 통계만 보여준다.
 * 회원은 스트릭·완료 수·크기별 최고 기록을, 비회원은 기록 대신 로그인 유도를 보여준다.
 */
import '@/pages/fence/fence.css';

import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import useFenceDialog from '@/hooks/fence/useFenceDialog';
import useFenceMember from '@/hooks/fence/useFenceMember';
import useFenceStatistics from '@/hooks/fence/useFenceStatistics';
import { useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { FENCE_SIZES, formatFenceTime } from '@/utils/fence/fenceGrid';
import { fenceShareText } from '@/utils/fence/fenceShare';
import { shareText } from '@/utils/share/shareText';

export default function FenceResultModal() {
  const result = useModalStore((s) => s.fenceResult);
  const close = useModalStore((s) => s.closeModal);
  const navigate = useNavigate();
  const dialog = useFenceDialog();
  const { memberId, isMember } = useFenceMember();
  const { data: stats } = useFenceStatistics(memberId);

  const login = () => {
    trackEvent('fence_login_click');
    close();
    navigate('/login');
  };
  const newGame = () => {
    const start = result?.onNewGame;
    close();
    start?.();
  };
  const best = (size: number) => stats?.records.find((r) => r.size === size)?.bestSeconds ?? null;
  const gameUrl = () => new URL('/slitherlink', window.location.origin).href;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(gameUrl());
      toast.success('게임 링크를 복사했어요.');
      trackEvent('fence_link_copied');
    } catch {
      toast.error('복사하지 못했어요. 잠시 후 다시 시도해주세요.');
    }
  };
  // 휴대폰은 기기 공유 화면으로, PC는 결과 텍스트 복사로 내 기록을 공유한다.
  const share = async () => {
    if (!result) return;
    const outcome = await shareText(
      fenceShareText({
        size: result.size,
        elapsedSeconds: result.elapsedSeconds,
        hintsUsed: result.hintsUsed,
        newRecord: result.newRecord,
        streak: isMember ? (stats?.currentStreak ?? null) : null,
        date: new Date(),
        url: gameUrl(),
      }),
    );
    if (outcome === 'copied') toast.success('내 기록을 복사했어요.');
    if (outcome === 'failed') toast.error('공유하지 못했어요. 잠시 후 다시 시도해주세요.');
    if (outcome === 'shared' || outcome === 'copied') trackEvent('fence_shared', { fence_size: result.size });
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="fence-result-title"
      className="fence-dialog fence-result font-pretendard text-body-s backdrop:bg-overlay"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="fence-dialog-content">
        <button type="button" className="fence-dialog-close fence-result-close" aria-label="닫기" onClick={close}>
          ×
        </button>
        {result ? (
          <div className="fence-result-hero">
            <span className="fence-result-check" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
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
          </div>
        ) : (
          <h2 id="fence-result-title" className="fence-result-title text-heading-5">
            내 기록
          </h2>
        )}

        {isMember ? (
          // 판 크기·풀이 시간보다 덜 눈에 띄도록 작은 글씨의 한 목록으로 묶는다.
          <section className="fence-stats" aria-label="울타리치기 통계">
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
              {FENCE_SIZES.map((size) => (
                <li key={size} className={result?.size === size ? 'is-current' : ''}>
                  <span>
                    <span aria-hidden="true">📍</span>
                    {size}×{size} 최고 기록
                  </span>
                  <strong>{best(size) === null ? '–' : formatFenceTime(best(size) ?? 0)}</strong>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="fence-login" aria-label="로그인 안내">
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

        {result && (
          <div className="fence-result-actions">
            <button type="button" className="fence-button fence-button--primary" onClick={newGame}>
              새 판 시작
            </button>
            <button
              type="button"
              className="fence-square-button"
              aria-label="게임 링크 복사"
              onClick={() => void copyLink()}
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
        )}
      </div>
    </dialog>
  );
}
