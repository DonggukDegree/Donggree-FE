/**
 * [울타리치기] 판 발급·표시 상태·전체 지우기·힌트·완성 처리
 * 판은 크기별로 하나씩 메모리에 두어 크기 탭을 오가도 풀던 판이 유지되고, 새 판 버튼으로만 바꾼다.
 * 화면을 나가면 사라지며, 서버는 판을 저장하지 않고 암호화된 토큰만 돌려준다.
 * 회원은 완성 시 서버가 정답·시간을 확인해 통계와 하루 1회 10P를 쌓고, 비회원은 화면에서만 완성을 보여준다.
 */
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { postFenceHint, postFencePuzzle } from '@/apis/fence/fence';
import { useCoreMutation } from '@/hooks/customQuery';
import useFenceCompletion from '@/hooks/fence/useFenceCompletion';
import useFenceMember from '@/hooks/fence/useFenceMember';
import useFenceSound from '@/hooks/fence/useFenceSound';
import { useModalStore } from '@/stores/modalStore';
import type { TFenceEdgeState, TFenceHintKind, TFencePuzzle, TFenceSize } from '@/types/fence/TFence';
import { trackEvent, trackOncePerVisit } from '@/utils/analytics/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import {
  analyzeFence,
  CROSS,
  EMPTY,
  emptyState,
  FENCE,
  getFenceElapsedSeconds,
  nextEdgeState,
  serializeState,
} from '@/utils/fence/fenceGrid';
import { haptic } from '@/utils/fence/fenceHaptic';

// 완성 연출(안쪽 그라데이션)이 끝난 뒤 결과 창을 띄운다.
const CELEBRATION_MS = 1300;
const SIZE_KEY = 'fence:size';
const HISTORY_LIMIT = 300;

type TFenceGame = {
  puzzle: TFencePuzzle;
  state: TFenceEdgeState[];
  history: TFenceEdgeState[][];
  startedAt: number;
  completedSeconds: number | null;
  hintsUsed: number;
};

export type TFenceHintMark = { edge: number; kind: TFenceHintKind; key: number };

// 마지막으로 고른 크기는 이 브라우저에서만 기억한다(저장소가 막혀도 기본 크기로 시작).
const readSize = (): TFenceSize => {
  try {
    const saved = Number(localStorage.getItem(SIZE_KEY));
    return saved === 7 || saved === 10 ? saved : 5;
  } catch {
    return 5;
  }
};
const saveSize = (size: TFenceSize) => {
  try {
    localStorage.setItem(SIZE_KEY, String(size));
  } catch {
    // 저장 실패는 무시한다.
  }
};

const HINT_MESSAGES: Record<TFenceHintKind, string> = {
  WRONG: '틀린 표시를 지웠어요.',
  FENCE: '여기에 울타리가 들어가요.',
  CROSS: '여기에는 울타리가 없어요.',
};

export default function useFenceGame() {
  const { memberId, isMember, isChecking } = useFenceMember();
  const openResult = useModalStore((s) => s.openFenceResult);
  const [size, setSize] = useState<TFenceSize>(readSize);
  const [games, setGames] = useState<Partial<Record<TFenceSize, TFenceGame>>>({});
  const visibleGame = games[size] ?? null;
  const [hintMark, setHintMark] = useState<TFenceHintMark | null>(null);
  const { soundOn, toggleSound, play: sound } = useFenceSound();
  const completion = useFenceCompletion();
  // 첫 판은 마운트 효과에서 요청하므로, StrictMode 재마운트에도 풀리도록 요청 중 상태를 직접 관리한다.
  const [issuing, setIssuing] = useState(true);
  const [issueFailed, setIssueFailed] = useState(false);
  // 끌어 칠하기처럼 한 렌더 안에서 여러 번 바꾸는 경우를 위해 최신 판·크기를 ref로도 들고 있는다.
  const gamesRef = useRef<Partial<Record<TFenceSize, TFenceGame>>>({});
  const sizeRef = useRef<TFenceSize>(size);
  const current = () => gamesRef.current[sizeRef.current] ?? null;
  const stroke = useRef<TFenceEdgeState | null>(null);
  const resultTimer = useRef<number | undefined>(undefined);
  const started = useRef(false);
  const hintSeq = useRef(0);

  const commit = (next: TFenceGame) => {
    gamesRef.current = { ...gamesRef.current, [next.puzzle.size]: next };
    setGames(gamesRef.current);
  };

  const issue = useCoreMutation(postFencePuzzle, {
    retry: false,
    onMutate: () => {
      setIssuing(true);
      setIssueFailed(false);
    },
    onSettled: () => setIssuing(false),
    onSuccess: (puzzle) => {
      const startedAt = performance.now();
      window.clearTimeout(resultTimer.current);
      setHintMark(null);
      commit({
        puzzle,
        state: emptyState(puzzle.size),
        history: [],
        startedAt,
        completedSeconds: null,
        hintsUsed: 0,
      });
      trackEvent('fence_started', { fence_size: puzzle.size });
    },
    onError: (error) => {
      setIssueFailed(true);
      toast.error(error.response?.data?.message ?? '판을 만들지 못했어요. 잠시 후 다시 시도해주세요.');
      trackErrorShown('fence', error);
    },
  });

  // 손을 댄 판을 다 풀지 않고 떠나면 이유·진행률·경과 시간을 남겨 이탈 지점을 본다.
  const trackAbandon = (reason: 'new_game' | 'exit') => {
    const game = current();
    if (!game || game.completedSeconds !== null || game.history.length === 0) return;
    const marked = game.state.filter((value) => value !== EMPTY).length;
    trackEvent('fence_abandoned', {
      fence_size: game.puzzle.size,
      fence_seconds: Math.max(1, Math.round((performance.now() - game.startedAt) / 1000)),
      fence_progress: Math.round((marked / game.state.length) * 100),
      fence_reason: reason,
    });
  };

  /** 크기 탭. 그 크기에서 풀던 판이 있으면 그대로 보여주고, 없을 때만 새로 받는다. */
  const selectSize = (next: TFenceSize) => {
    if (issuing || next === sizeRef.current) return;
    sizeRef.current = next;
    setSize(next);
    saveSize(next);
    setHintMark(null);
    stroke.current = null;
    if (gamesRef.current[next]) return;
    trackEvent('fence_new_game', { fence_size: next, fence_from: 'size' });
    issue.mutate(next);
  };

  /** 새 판 버튼. 지금 크기의 판을 새로 받아 바꾼다. */
  const newGame = (from: 'toolbar' | 'result' = 'toolbar') => {
    if (issuing) return;
    trackAbandon('new_game');
    trackEvent('fence_new_game', { fence_size: sizeRef.current, fence_from: from });
    window.clearTimeout(resultTimer.current);
    useModalStore.getState().closeFenceResult();
    setHintMark(null);
    issue.mutate(sizeRef.current);
  };

  // 처음 들어오면 마지막으로 고른 크기로 바로 시작한다. (StrictMode 이중 실행에도 한 판만 요청)
  useEffect(() => {
    trackOncePerVisit('fence_viewed');
    if (started.current) return;
    started.current = true;
    issue.mutate(readSize());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 화면을 떠나거나 탭을 닫을 때도 풀던 판의 이탈을 기록한다.
  useEffect(() => {
    const onPageHide = () => trackAbandon('exit');
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      trackAbandon('exit');
      window.clearTimeout(resultTimer.current);
      useModalStore.getState().closeFenceResult();
    };
    // 마운트·언마운트 때 한 번만 등록한다. trackAbandon은 ref로 최신 판을 읽는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = (solved: TFenceGame) => {
    const seconds = getFenceElapsedSeconds(solved.startedAt, performance.now());
    const done = { ...solved, completedSeconds: seconds };
    const attemptId = Symbol();
    commit(done);
    sound('solve');
    setHintMark(null);
    trackEvent('fence_completed', {
      fence_size: done.puzzle.size,
      fence_seconds: seconds,
      fence_hints: done.hintsUsed,
      fence_member: isMember,
    });
    if (memberId !== null) {
      completion.save(attemptId, memberId, {
        token: done.puzzle.token,
        state: serializeState(done.state),
        elapsedSeconds: seconds,
      });
    }
    window.clearTimeout(resultTimer.current);
    resultTimer.current = window.setTimeout(
      () =>
        openResult(
          {
            attemptId,
            size: done.puzzle.size,
            elapsedSeconds: seconds,
            hintsUsed: done.hintsUsed,
            newRecord: false,
            // 회원은 서버 확인 전까지 기록을 '확인 중'으로 둔다.
            confirmed: isMember ? null : false,
            ...completion.confirmed(attemptId),
          },
          () => newGame('result'),
        ),
      CELEBRATION_MS,
    );
  };

  /** 변 상태를 바꾸고, 완성되면 연출과 기록을 시작한다. */
  const apply = (updates: [number, TFenceEdgeState][], pushHistory: boolean, playSound = true) => {
    const game = current();
    if (!game || game.completedSeconds !== null) return false;
    const state = [...game.state];
    let changed = false;
    for (const [edge, value] of updates) {
      if (state[edge] === value) continue;
      state[edge] = value;
      changed = true;
    }
    if (!changed) return false;
    trackOncePerVisit('fence_first_input');
    const history = pushHistory ? [...game.history, game.state].slice(-HISTORY_LIMIT) : game.history;
    const next = { ...game, state, history };
    commit(next);
    const before = analyzeFence(game.puzzle.size, game.puzzle.clues, game.state);
    const after = analyzeFence(next.puzzle.size, next.puzzle.clues, state);
    if (after.solved) {
      finish(next);
      return true;
    }
    // 이번 표시로 규칙 위반이 새로 생기면 경고음, 아니면 바뀐 상태에 맞는 소리를 낸다.
    const worse =
      after.badEdges.size > before.badEdges.size ||
      after.badVertices.size > before.badVertices.size ||
      after.overCells.size > before.overCells.size;
    const last = updates[updates.length - 1]?.[1];
    if (playSound) sound(worse ? 'wrong' : last === FENCE ? 'fence' : last === CROSS ? 'cross' : 'erase');
    return true;
  };

  const hint = useCoreMutation(postFenceHint, {
    retry: false,
    onSuccess: (result, request) => {
      // 힌트를 받는 사이 다른 크기로 옮겼으면 그 판에는 적용하지 않는다.
      const game = current();
      if (!game || game.completedSeconds !== null || game.puzzle.token !== request.token) return;
      const value = result.kind === 'WRONG' ? EMPTY : result.kind === 'FENCE' ? FENCE : 2;
      commit({ ...game, hintsUsed: result.hintsUsed });
      hintSeq.current += 1;
      setHintMark({ edge: result.edge, kind: result.kind, key: hintSeq.current });
      apply([[result.edge, value as TFenceEdgeState]], true, false);
      sound('hint');
      trackEvent('fence_hint_used', { fence_size: game.puzzle.size, fence_hints: result.hintsUsed });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message ?? '힌트를 불러오지 못했어요. 잠시 후 다시 시도해주세요.');
      trackErrorShown('fence', error);
    },
  });

  // 누른 변은 다음 상태로 바꾸고, 그대로 끌면 지나가는 변을 같은 상태로 칠한다.
  const beginStroke = (edge: number) => {
    const game = current();
    if (!game || game.completedSeconds !== null || hint.isPending) return;
    const value = nextEdgeState(game.state[edge] ?? EMPTY);
    stroke.current = value;
    if (apply([[edge, value]], true)) haptic();
  };
  const continueStroke = (edge: number) => {
    if (stroke.current === null) return;
    if (apply([[edge, stroke.current]], false)) haptic();
  };
  const endStroke = () => {
    stroke.current = null;
  };

  /** 전체 지우기. 표시한 울타리·X를 모두 비우고 판과 시간은 그대로 둔다. */
  const clearAll = () => {
    const game = current();
    if (!game || game.completedSeconds !== null) return;
    const updates = game.state.flatMap((value, edge): [number, TFenceEdgeState][] =>
      value === EMPTY ? [] : [[edge, EMPTY]],
    );
    if (updates.length === 0) return;
    apply(updates, true, false);
    sound('erase');
    haptic();
    setHintMark(null);
    trackEvent('fence_cleared', { fence_size: game.puzzle.size });
  };

  const requestHint = () => {
    const game = current();
    if (!game || game.completedSeconds !== null || hint.isPending || game.hintsUsed >= game.puzzle.maxHints) return;
    hint.mutate({ token: game.puzzle.token, state: serializeState(game.state) });
  };

  // 게임 전에도 결과 창에서 새 판을 시작할 수 있게 새 판 동작을 함께 넘긴다.
  const showStatistics = () => openResult(null, () => newGame('result'));

  const analysis = visibleGame
    ? analyzeFence(visibleGame.puzzle.size, visibleGame.puzzle.clues, visibleGame.state)
    : null;
  return {
    size,
    game: visibleGame,
    analysis,
    hintMark,
    hintMessage: hintMark ? HINT_MESSAGES[hintMark.kind] : null,
    hintsRemaining: visibleGame ? visibleGame.puzzle.maxHints - visibleGame.hintsUsed : 0,
    isIssuing: issuing,
    issueFailed: issueFailed && !visibleGame,
    isHinting: hint.isPending,
    isMember,
    isChecking,
    memberId,
    selectSize,
    newGame,
    retry: () => issue.mutate(sizeRef.current),
    beginStroke,
    continueStroke,
    endStroke,
    clearAll,
    hasMarks: visibleGame ? visibleGame.state.some((value) => value !== EMPTY) : false,
    requestHint,
    showStatistics,
    soundOn,
    toggleSound,
  };
}
