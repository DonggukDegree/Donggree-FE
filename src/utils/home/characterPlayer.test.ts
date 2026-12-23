import { describe, expect, it } from 'vitest';

import { isSeamless, REACTION_MS, SCENE_MS } from '@/constants/characterMotions';
import { getCharacterPlan, type ICharacterPlan, type TPlanScene } from '@/utils/home/characterPlan';
import {
  addTouch,
  getNextStep,
  getPlaylist,
  getReaction,
  getStepMotion,
  getStepMs,
  type IPlayerStep,
} from '@/utils/home/characterPlayer';

const planWith = (special: TPlanScene | null, scenes: TPlanScene[]): ICharacterPlan => ({
  slot: 'slot',
  isAsleep: false,
  special,
  scenes,
});
const play = (first: IPlayerStep, playlist: readonly TPlanScene[], special: TPlanScene | null, count: number) => {
  const motions = [getStepMotion(first)];
  let step = first;
  for (let i = 1; i < count; i += 1) {
    step = getNextStep(step, playlist, true, special);
    motions.push(getStepMotion(step));
  }
  return motions;
};

describe('캐릭터 재생 순서', () => {
  it('인사 뒤 특이 장면, 시간표 순서로 이어지고 끝나면 특이 장면부터 되풀이한다', () => {
    const playlist = getPlaylist(planWith('rain', ['study', 'laptop']), 0);
    expect(play({ kind: 'hello', scene: null }, playlist, 'rain', 7)).toEqual([
      'hello',
      'rain',
      'idle',
      'study',
      'laptop',
      'rain',
      'idle',
    ]);
  });

  it('특이 장면이 없으면 시간표를 한 바퀴 돈 뒤에 한 번 숨을 고른다', () => {
    const playlist = getPlaylist(planWith(null, ['study', 'laptop']), 0);
    expect(play({ kind: 'hello', scene: null }, playlist, null, 6)).toEqual([
      'hello',
      'study',
      'laptop',
      'idle',
      'study',
      'laptop',
    ]);
  });

  it('자세가 이어지는 모션만 그대로 바꾼다', () => {
    expect(isSeamless('hello', 'idle')).toBe(true);
    expect(isSeamless('study', 'study-hello')).toBe(true);
    expect(isSeamless('cap-toss', 'graduation')).toBe(true);
    expect(isSeamless('hello', 'rain')).toBe(false);
    expect(isSeamless('rain', 'idle')).toBe(false);
    expect(isSeamless('study', 'jump')).toBe(false);
    expect(isSeamless('cap-toss', 'idle')).toBe(false);
  });

  it('같은 시간대에 다시 오면 특이 장면 뒤에 못 본 장면부터 잇는다', () => {
    expect(getPlaylist(planWith('rain', ['study', 'laptop']), 1)).toEqual(['rain', 'laptop', 'study']);
    expect(getPlaylist(planWith(null, ['study', 'laptop']), 2)).toEqual(['study', 'laptop']);
  });

  it('장면이 하나면 쉬지 않고, 정보를 받는 중이면 기본 동작으로 기다린다', () => {
    const sleeping: IPlayerStep = { kind: 'scene', scene: 'sleep' };
    expect(getNextStep(sleeping, ['sleep'], true, null)).toBe(sleeping);
    expect(getNextStep({ kind: 'hello', scene: null }, ['study'], false, null).kind).toBe('rest');
  });

  it('보던 장면이 시간표에서 빠지면 처음부터 잇는다', () =>
    expect(getNextStep({ kind: 'rest', scene: 'rain' }, ['eat', 'full'], true, null).scene).toBe('eat'));

  it('특이 장면은 6초, 시간표 장면은 12초를 채울 때까지 동작을 온전히 반복한다', () => {
    expect(getStepMs({ kind: 'scene', scene: 'rain' }, 'rain')).toBe(7200);
    expect(getStepMs({ kind: 'scene', scene: 'eat' }, 'rain')).toBe(12000);
    expect(getStepMs({ kind: 'scene', scene: 'wake' }, null)).toBe(REACTION_MS.wake);
  });
});

describe('캐릭터 반응', () => {
  it('첫 반응은 하던 일에 맞추고 그다음부터 차례로 돈다', () => {
    const step: IPlayerStep = { kind: 'scene', scene: 'eat' };
    expect(getReaction(step, 0, 0, 1)).toBe('eat-share');
    expect([0, 1, 2, 3, 4, 5].map((turn) => getReaction(step, 1, turn, 1))).toEqual([
      'jump',
      'love',
      'highfive',
      'peekaboo',
      'fighting',
      'jump',
    ]);
  });

  it('자는 중에는 몇 번을 눌러도 일어나기', () =>
    expect(getReaction({ kind: 'scene', scene: 'sleep' }, 3, 1, 1)).toBe('wake'));

  it('2.5초 안에 다섯 번 누르면 어지러워한다', () => {
    const tap = (times: number[]) =>
      times.reduce<ReturnType<typeof addTouch>>((state, now) => addTouch(state.times, now), {
        times: [],
        isDizzy: false,
      });
    expect(tap([0, 300, 600, 900, 1200]).isDizzy).toBe(true);
    expect(tap([0, 1000, 2000, 3000, 4000]).isDizzy).toBe(false);
  });
});

it('만들어 둔 모션 42개가 모두 쓰인다', () => {
  const used = new Set<string>(['hello', 'idle', 'dizzy']);
  const scenes = new Set<TPlanScene>();
  const events = [
    { title: '중간시험', startsOn: '2027-04-20', endsOn: '2027-04-26' },
    { title: '학위수여식', startsOn: '2027-08-20', endsOn: '2027-08-20' },
  ];
  const weather = { temperature: 0, highest: 10, lowest: 0, sky: 'CLEAR', rain: null, maxGust: 0 } as const;
  const weathers = [
    { ...weather, sky: 'SNOW' },
    { ...weather, sky: 'RAIN' },
    { ...weather, maxGust: 20 },
    { ...weather, highest: 35 },
    { ...weather, lowest: -12 },
  ] as const;
  const add = (options: Parameters<typeof getCharacterPlan>[0]) => {
    const { special, scenes: list } = getCharacterPlan(options);
    [...(special ? [special] : []), ...list].forEach((scene) => scenes.add(scene));
  };
  for (const date of ['2027-03-10', '2027-03-13', '2027-04-21', '2027-08-10', '2027-10-13', '2027-05-13']) {
    for (let hour = 0; hour < 24; hour += 1) add({ date, hour, events });
  }
  weathers.forEach((item) => add({ date: '2027-03-10', hour: 9, weather: item }));
  add({ date: '2027-03-10', hour: 9, fineDust: { pm10: 200, pm25: 80, grade: 'VERY_BAD' } });
  add({ date: '2027-03-10', hour: 15, hasSolvedMystery: true });
  scenes.forEach((scene) => {
    used.add(scene);
    for (let turn = 0; turn < 6; turn += 1) {
      used.add(getReaction({ kind: 'scene', scene }, 0, turn, 4));
      used.add(getReaction({ kind: 'scene', scene }, 1, turn, 4));
    }
  });
  const all = [...Object.keys(SCENE_MS), ...Object.keys(REACTION_MS)];
  expect(all).toHaveLength(42);
  expect(all.filter((motion) => !used.has(motion))).toEqual([]);
});
