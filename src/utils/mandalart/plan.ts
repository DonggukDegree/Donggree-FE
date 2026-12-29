/** [만다라트] UI 순서와 API 저장 키, 한 칸을 수정하거나 체크할 때의 규칙 */
import { themeKeys } from '@/constants/mandalart';
import type { TPlan, TSavedPlan, TSaveRequest } from '@/types/mandalart/TMandalart';

import { sample } from './examples';
import { fonts } from './fonts';

const exampleFonts = [2, 1, 0, 3, 4, 1];
export function createExample(t = 2): TPlan {
  return { t, f: exampleFonts[t] ?? 0, goals: sample.map((row) => [...row]), done: Array<boolean>(64).fill(false) };
}
export function toRequest({ t, f, goals, done }: TPlan, version: number | null): TSaveRequest {
  return { theme: themeKeys[t]!, font: fonts[f]!.key, version, goals, done };
}
export function fromResponse({ theme, font, goals, done }: TSavedPlan): TPlan {
  return { t: themeKeys.indexOf(theme), f: fonts.findIndex((face) => face.key === font), goals, done };
}
// 한글 조합 중에는 공백을 그대로 두고 입력을 마친 뒤에만 정리한다.
export function changeGoal(plan: TPlan, g: number, idx: number, input: string, typing = false) {
  const text = typing
    ? input
    : Array.from(
        input
          .replace(/[\p{Cc}\p{Cs}]/gu, ' ')
          .trim()
          .slice(0, idx ? 16 : 10),
      )
        .filter((c) => !/\p{Cs}/u.test(c))
        .join('');
  if (text === plan.goals[g]?.[idx]) return plan;
  const goals = plan.goals.map((row, i) => (g === i ? row.map((v, j) => (idx === j ? text : v)) : row));
  const done = idx ? plan.done.map((v, i) => (i === 8 * g + idx - 1 ? false : v)) : plan.done;
  return { ...plan, goals, done };
}
// 입력 도중 지웠다가 원래대로 돌린 목표는 기존 달성 기록을 유지한다.
export function applyEdits(original: TPlan, draft: TPlan) {
  let result = original;
  draft.goals.forEach((row, g) =>
    row.forEach((text, idx) => {
      if (text !== original.goals[g]?.[idx]) result = changeGoal(result, g, idx, text);
    }),
  );
  if (draft.f === original.f && draft.t === original.t) return result;
  return { ...result, f: draft.f, t: draft.t };
}
export function clearChecks(plan: TPlan): TPlan {
  if (!plan.done.some(Boolean)) return plan;
  return { ...plan, done: plan.done.map(() => false) };
}
export function toggleGoal(plan: TPlan, g: number, idx: number) {
  if (!idx || !plan.goals[g]?.[idx]) return plan;
  return { ...plan, done: plan.done.map((v, i) => (i === 8 * g + idx - 1 ? !v : v)) };
}
// 카카오 로그인과 온보딩 왕복에만 사용하고 회원 데이터는 브라우저 저장소에 쓰지 않는다.
const draftKey = 'mandalart.2027.login';
export function keepDraft(plan: TPlan) {
  try {
    sessionStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), plan }));
    return true;
  } catch {
    return false;
  }
}
export function forgetDraft() {
  try {
    sessionStorage.removeItem(draftKey);
  } catch {
    return;
  }
}
export function readDraft(): TPlan | null {
  try {
    const { at, plan } = JSON.parse(sessionStorage.getItem(draftKey) ?? '{}') as { at: number; plan: TPlan };
    if (
      !Number.isFinite(at) ||
      at > Date.now() ||
      Date.now() - at > 1800000 ||
      !Number.isInteger(plan.t) ||
      !themeKeys[plan.t] ||
      !Number.isInteger(plan.f) ||
      !fonts[plan.f]
    )
      return null;
    if (
      !Array.isArray(plan.goals) ||
      plan.goals.length !== 8 ||
      !plan.goals.every(
        (row) =>
          Array.isArray(row) &&
          row.length === 9 &&
          row.every((v, i) => typeof v === 'string' && v.length <= (i ? 16 : 10)),
      )
    )
      return null;
    return { t: plan.t, f: plan.f, goals: plan.goals, done: Array<boolean>(64).fill(false) };
  } catch {
    return null;
  }
}
