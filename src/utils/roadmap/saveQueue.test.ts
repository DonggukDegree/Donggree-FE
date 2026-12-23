/** [수강 로드맵] 자동 저장 순서, 묶어 보내기, 실패 후 재시도 검증 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import type { TRoadmap, TRoadmapPlan } from '@/types/roadmap/TRoadmap';
import { clearUnsavedPlan, createSaveQueue, getUnsavedPlan, SAVE_DELAY } from '@/utils/roadmap/saveQueue';

const plan = (key: string): TRoadmapPlan => ({ semesters: [], courses: [], checkedKeys: [key] });
const saved = (source: TRoadmapPlan) => ({ plan: source }) as TRoadmap;

const OWNER = 1;

const setUp = (initial: TRoadmapPlan | null = null) => {
  const requests: { plan: TRoadmapPlan; resolve: () => void; reject: () => void }[] = [];
  const onSaved = vi.fn();
  const onStatus = vi.fn();
  const queue = createSaveQueue({
    owner: OWNER,
    initial,
    send: (source) =>
      new Promise<TRoadmap>((resolve, reject) => {
        requests.push({ plan: source, resolve: () => resolve(saved(source)), reject: () => reject(new Error()) });
      }),
    onSaved,
    onStatus,
  });
  return { queue, requests, onSaved, onStatus, sent: () => requests.map((request) => request.plan.checkedKeys[0]) };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('잇달아 바꾸면 마지막 계획만 한 번 보낸다', async () => {
  const { queue, sent } = setUp();
  queue.add(plan('a'));
  await vi.advanceTimersByTimeAsync(SAVE_DELAY - 1);
  queue.add(plan('b'));
  await vi.advanceTimersByTimeAsync(SAVE_DELAY);
  expect(sent()).toEqual(['b']);
});

it('보내는 중에 바꾸면 앞의 저장이 끝난 뒤 최신 계획을 보낸다', async () => {
  const { queue, requests, sent, onStatus } = setUp();
  queue.add(plan('a'));
  queue.flush();
  queue.add(plan('b'));
  queue.add(plan('c'));
  await vi.advanceTimersByTimeAsync(SAVE_DELAY);
  expect(sent()).toEqual(['a']);

  requests[0]?.resolve();
  await vi.advanceTimersByTimeAsync(0);
  expect(sent()).toEqual(['a', 'c']);
  expect(onStatus).toHaveBeenLastCalledWith('saving');

  requests[1]?.resolve();
  await vi.advanceTimersByTimeAsync(0);
  expect(onStatus).toHaveBeenLastCalledWith('saved');
});

it('실패하면 알리고, 다시 저장하면 같은 계획을 보낸다', async () => {
  const { queue, requests, sent, onSaved, onStatus } = setUp();
  queue.add(plan('a'));
  queue.flush();
  requests[0]?.reject();
  await vi.advanceTimersByTimeAsync(0);
  expect(onStatus).toHaveBeenLastCalledWith('failed');
  expect(onSaved).not.toHaveBeenCalled();

  queue.flush();
  expect(sent()).toEqual(['a', 'a']);
});

it('바꾼 것이 없으면 보내지 않는다', () => {
  const { queue, sent } = setUp();
  queue.flush();
  expect(sent()).toEqual([]);
});

it('저장하지 못한 계획은 같은 회원이 다시 열 때까지 남기고, 저장하면 지운다', async () => {
  const first = setUp();
  first.queue.add(plan('a'));
  first.queue.flush();
  first.requests[0]?.reject();
  await vi.advanceTimersByTimeAsync(0);
  expect(getUnsavedPlan(OWNER)).toEqual(plan('a'));
  expect(getUnsavedPlan(2)).toBeNull();

  const second = setUp(getUnsavedPlan(OWNER));
  second.queue.flush();
  expect(second.sent()).toEqual(['a']);
  second.requests[0]?.resolve();
  await vi.advanceTimersByTimeAsync(0);
  expect(getUnsavedPlan(OWNER)).toBeNull();
});

it('학과를 바꾸려고 닫으면 지금까지 고친 계획만 보내고, 실패해도 다시 보내지 않는다', async () => {
  const { queue, requests, sent } = setUp();
  queue.add(plan('a'));
  queue.close();
  expect(sent()).toEqual(['a']);
  requests[0]?.reject();
  await vi.advanceTimersByTimeAsync(0);

  queue.flush();
  expect(sent()).toEqual(['a']);
  expect(getUnsavedPlan(OWNER)).toEqual(plan('a'));
  clearUnsavedPlan();
  expect(getUnsavedPlan(OWNER)).toBeNull();
});
