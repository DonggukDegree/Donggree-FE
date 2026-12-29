import { afterEach, describe, expect, it, vi } from 'vitest';

import { geometry } from './geometry';
import {
  applyEdits,
  changeGoal,
  clearChecks,
  createExample,
  forgetDraft,
  fromResponse,
  keepDraft,
  readDraft,
  toggleGoal,
  toRequest,
} from './plan';
import { progress } from './progress';

describe('2027 만다라트', () => {
  it('수정 완료 전 원본을 보존하고 저장할 때 달라진 실천의 체크만 지운다', () => {
    const original = toggleGoal(toggleGoal(createExample(), 0, 1), 7, 8);
    const typing = changeGoal(original, 0, 1, '입력 중', true);
    const restored = changeGoal(typing, 0, 1, original.goals[0]![1]! + '  ', true);
    expect(applyEdits(original, restored)).toBe(original);
    const draft = changeGoal(changeGoal(restored, 0, 0, '새 목표'), 7, 8, '  산책 ', true);
    const saved = applyEdits(original, { ...draft, t: 4, f: 3 });
    expect(saved.goals[0]![0]).toBe('새 목표');
    expect(saved.goals[7]![8]).toBe('산책');
    expect(saved.done[0]).toBe(true);
    expect(saved.done[63]).toBe(false);
    expect([saved.t, saved.f]).toEqual([4, 3]);
    expect(original.done[63]).toBe(true);
    expect(original.goals[0]![0]).not.toBe('새 목표');
  });
  it('세부 목표만 세고 확대와 전체 체크가 같은 달성률에 반영된다', () => {
    const plan = createExample();
    expect(progress(plan)).toEqual({ completed: 0, total: 64, percent: 0 });
    const checked = toggleGoal(toggleGoal(plan, 0, 1), 7, 8);
    expect(progress(checked)).toEqual({ completed: 2, total: 64, percent: 3 });
    expect(progress(checked, 7)).toEqual({ completed: 1, total: 8, percent: 13 });
    expect(progress(toggleGoal(checked, 7, 8)).completed).toBe(1);
    expect(progress(changeGoal(checked, 7, 8, ' '))).toEqual({ completed: 1, total: 63, percent: 2 });
  });
  it('비어 있는 목표 묶음을 완료로 세지 않는다', () => {
    const plan = createExample();
    plan.goals.forEach((row) => row.fill('', 1));
    expect(progress(plan)).toEqual({ completed: 0, total: 0, percent: 0 });
    expect(progress(toggleGoal(changeGoal(plan, 7, 8, '산책'), 7, 8))).toEqual({
      completed: 1,
      total: 1,
      percent: 100,
    });
  });
  it('체크를 전체 해제해도 원본과 모든 목표, 글꼴, 아코 프레임을 유지한다', () => {
    const original = toggleGoal(toggleGoal({ ...createExample(6), f: 3 }, 0, 1), 7, 8);
    const cleared = clearChecks(original);
    expect(progress(original).completed).toBe(2);
    expect(progress(cleared)).toEqual({ completed: 0, total: 64, percent: 0 });
    expect(toRequest(cleared, 4)).toEqual({
      theme: 'ako',
      font: 'round',
      version: 4,
      goals: original.goals,
      done: Array(64).fill(false),
    });
    expect(clearChecks(cleared)).toBe(cleared);
  });
  it('기존 테마와 아코 프레임, 다섯 글꼴의 저장 키를 유지한다', () => {
    const themes = ['white', 'blue', 'red', 'green', 'pink', 'mono', 'ako'];
    const keys = ['hand', 'sans', 'serif', 'round', 'pen'];
    for (let t = 0; t < themes.length; t++)
      for (let f = 0; f < keys.length; f++) {
        const plan = { ...createExample(t), f };
        expect(toRequest(plan, null).theme).toBe(themes[t]);
        expect(toRequest(plan, null).font).toBe(keys[f]);
        expect(fromResponse({ ...toRequest(plan, null), version: 0 })).toEqual(plan);
      }
  });
  it('묶음별 첫 칸은 제목이고 수정한 실천만 체크를 해제한다', () => {
    const plan = toggleGoal(toggleGoal(createExample(), 0, 1), 7, 8);
    expect(plan.done[63]).toBe(true);
    expect(toggleGoal(plan, 0, 0)).toBe(plan);
    const edited = changeGoal(plan, 7, 8, ' 요가 ');
    expect(edited.goals[7]?.[8]).toBe('요가');
    expect(edited.done[63]).toBe(false);
    expect(edited.done[0]).toBe(true);
    expect(plan.done[63]).toBe(true);
  });
  it('빈칸은 체크할 수 없고 입력 제한에서 이모지를 반으로 자르지 않는다', () => {
    const empty = changeGoal(createExample(), 1, 2, '  ');
    expect(toggleGoal(empty, 1, 2)).toBe(empty);
    expect(changeGoal(empty, 1, 0, '가'.repeat(9) + '💙').goals[1]?.[0]).toBe('가'.repeat(9));
  });
});

describe('만다라트 복귀와 칸 좌표', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  it('로그인 중에만 초안을 유지하고 만료된 기록을 복원하지 않는다', () => {
    vi.useFakeTimers();
    const values = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => values.get(k),
      setItem: (k: string, v: string) => values.set(k, v),
      removeItem: (k: string) => values.delete(k),
    });
    const plan = { ...createExample(6), f: 4 };
    expect(keepDraft(plan)).toBe(true);
    expect(readDraft()).toEqual(plan);
    forgetDraft();
    expect(readDraft()).toBeNull();
    keepDraft(plan);
    vi.advanceTimersByTime(1800001);
    expect(readDraft()).toBeNull();
  });
  it('9×9는 연도 한 칸과 핵심 목표 8쌍, 실천 64칸이다', () => {
    const cells = geometry('full').hits;
    expect(cells).toHaveLength(81);
    expect(cells.filter((c) => c.fixed)).toHaveLength(1);
    const tasks = cells.filter((c) => c.idx > 0);
    expect(tasks).toHaveLength(64);
    expect(new Set(tasks.map((c) => 8 * c.g + c.idx - 1)).size).toBe(64);
    for (let group = 0; group < 8; group++) {
      expect(cells.filter((c) => c.g === group && c.idx === 0)).toHaveLength(2);
      expect(geometry('detail', group).hits.filter((c) => !c.middle)).toHaveLength(8);
    }
  });
});
