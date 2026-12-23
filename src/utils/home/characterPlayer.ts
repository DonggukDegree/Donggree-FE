/**
 * [새 홈] 캐릭터 장면을 이어 재생하는 순서
 * 인사(시간대 첫 방문만) > 특이 장면 > 숨 고르기(기본 동작 한 번) > 시간표 장면을 차례로 > 다시 특이 장면
 * 특이 장면이 없으면 시간표를 한 바퀴 돈 뒤에 숨을 고른다.
 */
import { getMotionMs, type TMotion, type TReaction } from '@/constants/characterMotions';
import type { ICharacterPlan, TPlanScene } from '@/utils/home/characterPlan';

export interface IPlayerStep {
  kind: 'hello' | 'scene' | 'rest';
  scene: TPlanScene | null; // 지금 장면. 쉬는 중이면 방금 끝난 장면
}

const SCENE_MIN_MS = 12_000;
const SPECIAL_MIN_MS = 6_000;

/** 시간대에 다시 왔으면 지난번에 본 다음 장면부터 이어지도록 시간표를 돌린다. */
export const getPlaylist = ({ special, scenes }: ICharacterPlan, start: number): readonly TPlanScene[] => {
  const from = start % scenes.length;
  return [...(special ? [special] : []), ...scenes.slice(from), ...scenes.slice(0, from)];
};

export const getStepMotion = ({ kind, scene }: IPlayerStep): TMotion =>
  kind === 'hello' ? 'hello' : kind === 'scene' && scene ? scene : 'idle';

/** 장면을 보여줄 시간. 동작이 중간에 끊기지 않게 정해진 시간을 채울 때까지 온전히 반복한다. */
export const getStepMs = (step: IPlayerStep, special: TPlanScene | null) => {
  const motionMs = getMotionMs(getStepMotion(step));
  if (step.kind !== 'scene' || step.scene === 'wake') return motionMs;
  return Math.ceil((step.scene === special ? SPECIAL_MIN_MS : SCENE_MIN_MS) / motionMs) * motionMs;
};

export const getNextStep = (
  step: IPlayerStep,
  playlist: readonly TPlanScene[],
  isReady: boolean,
  special: TPlanScene | null,
): IPlayerStep => {
  // 날씨처럼 아직 받는 정보가 있으면 기본 동작으로 기다린다.
  if (!isReady) return { kind: 'rest', scene: step.scene };
  // 장면이 하나뿐이면(자는 시간) 쉬지 않고 이어 간다.
  if (step.kind === 'scene' && playlist.length === 1 && playlist[0] === step.scene) return step;
  if (step.kind === 'scene' && step.scene === (special ?? playlist.at(-1))) return { kind: 'rest', scene: step.scene };
  const index = step.scene ? playlist.indexOf(step.scene) : -1;
  return { kind: 'scene', scene: playlist[(index + 1) % playlist.length] ?? null };
};

// 하던 일에 어울리는 반응. 적지 않은 장면은 까꿍이다.
const SCENE_REACTIONS: Partial<Record<TPlanScene, TReaction>> = {
  'study': 'study-hello',
  'eat': 'eat-share',
  'meditate': 'meditate-peek',
  'shortform': 'phone-hide',
  'sleep': 'wake',
  'graduation': 'cap-toss',
  'laptop': 'fighting',
  'doze-study': 'breathe',
  'sleepy': 'breathe',
  'lantern-walk': 'hapjang',
  'tea': 'hapjang',
  'prostration': 'hapjang',
  'go-school': 'highfive',
  'music': 'jump',
  'full': 'jump',
  'diary': 'love',
};
// 자세가 크게 달라 다른 반응으로 넘어가지 않는 장면
const FIXED_REACTIONS: readonly TPlanScene[] = ['sleep', 'graduation'];
const REACTIONS: readonly TReaction[] = ['jump', 'love', 'highfive', 'peekaboo', 'fighting'];
const SPRING_REACTIONS: readonly TReaction[] = [...REACTIONS, 'gift-petal'];

/**
 * 눌렀을 때의 반응. 장면마다 첫 반응은 하던 일에 맞추고, 그다음부터 여러 반응을 차례로 보인다.
 * @param touches 이 장면에서 이미 반응한 횟수
 * @param turn 차례로 도는 반응의 순번
 */
export const getReaction = (step: IPlayerStep, touches: number, turn: number, month: number): TReaction => {
  if (step.kind === 'scene' && step.scene && (touches === 0 || FIXED_REACTIONS.includes(step.scene))) {
    return SCENE_REACTIONS[step.scene] ?? 'peekaboo';
  }
  const reactions = month >= 3 && month <= 5 ? SPRING_REACTIONS : REACTIONS;
  return reactions[turn % reactions.length] ?? 'jump';
};

const DIZZY_TOUCHES = 5;
const DIZZY_MS = 2_500;

/** 짧은 시간에 연달아 눌렀는지. 누른 시각 목록은 최근 것만 남긴다. */
export const addTouch = (times: readonly number[], now: number) => {
  const recent = [...times.filter((time) => now - time < DIZZY_MS), now];
  const isDizzy = recent.length >= DIZZY_TOUCHES;
  return { times: isDizzy ? [] : recent, isDizzy };
};
