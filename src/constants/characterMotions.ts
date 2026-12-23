/**
 * [새 홈] 캐릭터 모션과 한 번 재생하는 시간(ms). 그림 파일의 manifest.json과 같은 값이다.
 * 장면은 끝과 처음이 이어져 반복하고, 반응은 한 번만 재생한다.
 */
export const SCENE_MS = {
  'idle': 4000,
  'meditate': 3600,
  'go-school': 3000,
  'hungry': 3400,
  'eat': 4000,
  'full': 3200,
  'study': 3600,
  'laptop': 3400,
  'doze-study': 4000,
  'music': 3200,
  'tea': 3600,
  'lantern-walk': 3600,
  'shortform': 3200,
  'diary': 3400,
  'sleepy': 3600,
  'sleep': 3200,
  'rain': 3600,
  'snow': 3600,
  'wind': 3400,
  'dust': 3200,
  'hot': 3200,
  'cold': 3200,
  'autumn': 3600,
  'graduation': 3800,
  'prostration': 4800,
  'idea': 3200,
} as const;

export const REACTION_MS = {
  'hello': 2000,
  'jump': 2000,
  'love': 2000,
  'highfive': 1800,
  'dizzy': 2200,
  'peekaboo': 2200,
  'fighting': 2000,
  'gift-petal': 2200,
  'hapjang': 2200,
  'breathe': 2400,
  'study-hello': 2000,
  'eat-share': 2200,
  'meditate-peek': 2000,
  'phone-hide': 2000,
  'wake': 2400,
  'cap-toss': 2200,
} as const;

export type TScene = keyof typeof SCENE_MS;
export type TReaction = keyof typeof REACTION_MS;
export type TMotion = TScene | TReaction;

export const getMotionMs = (motion: TMotion) => ({ ...SCENE_MS, ...REACTION_MS })[motion];

/** 위로 튀거나 넓게 움직여 사방에 여백을 더한 그림(다른 그림은 520px, 이 그림은 720px) */
export const WIDE_MOTIONS: readonly TMotion[] = ['lantern-walk', 'rain', 'cap-toss'];

/** 다른 장면의 자세에서 시작하는 반응. 그 장면에서는 바로 이어진다. */
const START_SCENES: Partial<Record<TMotion, TMotion>> = {
  'study-hello': 'study',
  'eat-share': 'eat',
  'meditate-peek': 'meditate',
  'phone-hide': 'shortform',
  'wake': 'sleep',
  'cap-toss': 'graduation',
};
// 기본 자세에서 시작해 기본 자세로 끝나는 장면
const NEUTRAL_SCENES: readonly TMotion[] = ['idle', 'wind', 'prostration', 'idea'];

const isReaction = (motion: TMotion) => motion in REACTION_MS;

/** 앞 그림의 끝과 새 그림의 시작 자세가 같아 그대로 바꿔도 되는지. 아니면 폴짝 뛰면서 바꾼다. */
export const isSeamless = (from: TMotion, to: TMotion) => {
  if (from === to || START_SCENES[to] === from || (from === 'cap-toss' && to === 'graduation')) return true;
  if (START_SCENES[to] || !(isReaction(to) || NEUTRAL_SCENES.includes(to))) return false;
  // 반응은 앞 동작을 끊고 나오므로 자세가 거의 그대로인 기본 동작에서만 바로 잇는다.
  return (
    from === 'idle' || (!isReaction(to) && from !== 'cap-toss' && (isReaction(from) || NEUTRAL_SCENES.includes(from)))
  );
};
