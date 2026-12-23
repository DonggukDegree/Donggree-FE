/**
 * [새 홈] 캐릭터 장면 재생기
 * 장면을 차례로 넘기고, 누르면 반응을 보인 뒤 끊긴 곳의 남은 시간부터 잇는다. 화면에 보이지 않는 동안에는 멈춘다.
 */
import { useEffect, useRef, useState } from 'react';

import { getMotionMs, type TReaction } from '@/constants/characterMotions';
import { readNextScene, saveNextScene } from '@/utils/home/characterMemory';
import type { ICharacterPlan } from '@/utils/home/characterPlan';
import {
  addTouch,
  getNextStep,
  getPlaylist,
  getReaction,
  getStepMotion,
  getStepMs,
  type IPlayerStep,
} from '@/utils/home/characterPlayer';

interface IPlayerOptions {
  plan: ICharacterPlan;
  month: number;
  isReady: boolean; // 특이 장면을 정할 정보를 다 받았는지
  isActive: boolean; // 화면에 보이는지
  hasImage: boolean; // 그림이 없으면 받기를 기다리지 않고 말풍선만 넘긴다
}

// 다시 와서 첫 장면을 정하기를 기다리는 상태
const isWaiting = ({ kind, scene }: IPlayerStep) => kind === 'rest' && scene === null;

interface IPlayerState {
  step: IPlayerStep;
  reaction: TReaction | null;
  playId: number; // 같은 모션이라도 다시 재생할 때마다 바뀐다
}

/** 시간대가 바뀌면 호출부가 key로 새로 만든다. */
export default function useCharacterPlayer({ plan, month, isReady: hasData, isActive, hasImage }: IPlayerOptions) {
  const { slot, scenes, special, isAsleep } = plan;
  // 자는 시간에는 깨어 있는 모습이 먼저 보이지 않도록 정보를 기다리지 않고 바로 잔다.
  const isReady = hasData || isAsleep;
  const [saved] = useState(() => readNextScene(slot));
  const [{ step, reaction, playId }, setState] = useState<IPlayerState>(() => {
    const isFirstVisit = saved === null && !isAsleep;
    const waiting: IPlayerStep = { kind: 'rest', scene: null };
    return {
      step: isFirstVisit
        ? { kind: 'hello', scene: null }
        : isReady
          ? getNextStep(waiting, getPlaylist(plan, saved ?? 0), true, special)
          : waiting,
      reaction: null,
      playId: 0,
    };
  });
  const [loadedId, setLoadedId] = useState(-1);
  const left = useRef<{ step: IPlayerStep; ms: number } | null>(null);
  const touches = useRef<{ step: IPlayerStep | null; count: number; turn: number; times: number[] }>({
    step: null,
    count: 0,
    turn: 0,
    times: [],
  });

  // 배열은 시간표가 같아도 렌더마다 새로 만들어지므로 내용으로 비교한다.
  const playlistKey = getPlaylist({ slot, isAsleep, special, scenes }, saved ?? 0).join(',');
  // 첫 장면을 기다리던 중이면 기본 동작 그림을 다 받지 않았어도 정보가 오는 대로 넘어간다.
  const isPlaying = isActive && (!hasImage || loadedId === playId || (isWaiting(step) && isReady));

  useEffect(() => {
    if (!isPlaying || reaction) return;
    const playlist = playlistKey.split(',') as ReturnType<typeof getPlaylist>[number][];
    const remaining = left.current?.step === step ? left.current.ms : getStepMs(step, special);
    const ms = isWaiting(step) && isReady ? 0 : remaining;
    const startedAt = performance.now();
    let timer = 0;
    const advance = () => {
      const next = getNextStep(step, playlist, isReady, special);
      if (next === step) {
        timer = window.setTimeout(advance, getStepMs(step, special));
        return;
      }
      setState((state) => ({ step: next, reaction: null, playId: state.playId + 1 }));
    };
    timer = window.setTimeout(advance, ms);
    return () => {
      window.clearTimeout(timer);
      left.current = { step, ms: Math.max(0, ms - (performance.now() - startedAt)) };
    };
  }, [isPlaying, reaction, step, playlistKey, special, isReady]);

  useEffect(() => {
    if (!isPlaying || !reaction) return;
    const timer = window.setTimeout(
      () => setState((state) => ({ ...state, reaction: null, playId: state.playId + 1 })),
      getMotionMs(reaction),
    );
    return () => window.clearTimeout(timer);
  }, [isPlaying, reaction, playId]);

  // 다시 왔을 때 이어 볼 순번. 인사만 보고 나가도 이 시간대에 온 것으로 센다.
  const sceneIndex = step.kind === 'scene' && step.scene && step.scene !== special ? scenes.indexOf(step.scene) : -1;
  useEffect(() => {
    if (sceneIndex >= 0) saveNextScene(slot, sceneIndex + 1);
    else if (step.kind === 'hello') saveNextScene(slot, 0);
  }, [slot, sceneIndex, step.kind]);

  const touch = () => {
    const current = touches.current;
    const { times, isDizzy } = addTouch(current.times, performance.now());
    current.times = times;
    // 반응하는 동안 누른 것은 세기만 한다. 연달아 누르면 바로 어지러워한다.
    if (reaction && !isDizzy) return;
    if (current.step !== step) Object.assign(current, { step, count: 0 });
    const next = isDizzy ? 'dizzy' : getReaction(step, current.count, current.turn, month);
    if (!isDizzy && (step.kind !== 'scene' || current.count > 0)) current.turn += 1;
    current.count += 1;
    setState((state) => ({ ...state, reaction: next, playId: state.playId + 1 }));
  };

  const playlist = playlistKey.split(',') as ReturnType<typeof getPlaylist>[number][];
  return {
    step,
    reaction,
    playId,
    motion: reaction ?? getStepMotion(step),
    nextMotion: reaction ? getStepMotion(step) : getStepMotion(getNextStep(step, playlist, isReady, special)),
    isWaiting: !reaction && isWaiting(step),
    touch,
    onLoaded: setLoadedId,
  };
}
