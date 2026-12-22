/** [수강 로드맵] 남은 요건을 학기마다 나눠 담기 */
import type { TRequirementItem, TRoadmap, TRoadmapCourse, TRoadmapPlan } from '@/types/roadmap/TRoadmap';
import { distributeGoals } from '@/utils/roadmap/goal';
import {
  DEFAULT_CREDITS,
  defaultAmount,
  placedCourse,
  roadmapProgress,
  semesterCredits,
  sumCredits,
} from '@/utils/roadmap/requirement';
import { isSeasonal, maxCreditsOf, semesterRank } from '@/utils/roadmap/semester';
import { createUuid } from '@/utils/uuid';

export const MAX_COURSES = 150;
const LIBERAL_ARTS_KEY = 'free:LIBERAL_ARTS';

export const createCourse = (item: TRequirementItem, semester: string, credits: number): TRoadmapCourse => ({
  id: createUuid(),
  requirementKey: item.key,
  semester,
  // 성적표를 다시 올려 요건이 사라져도 이름이 남도록 필수 과목은 이름을 함께 저장한다.
  name: item.kind === 'REQUIRED' ? item.name.slice(0, 50) : '',
  courseCode: '',
  alternative: '',
  credits,
  english: false,
});

const splitCredits = (credits: number) => {
  const parts: number[] = [];
  for (let rest = credits; rest > 0; rest -= DEFAULT_CREDITS) parts.push(Math.min(DEFAULT_CREDITS, rest));
  return parts;
};

export type TAutofillResult = { plan: TRoadmapPlan; added: number; complete: boolean };

export const autofillPlan = (
  roadmap: TRoadmap,
  source: TRoadmapPlan,
  earliest: string,
  amounts: Record<string, number> = {},
): TAutofillResult => {
  const start = roadmapProgress(roadmap, source, amounts);
  const { goals } = distributeGoals(source, start.left, earliest);
  let plan = source;

  // 목표가 가장 많이 남은 학기에 담는다. 계절학기는 목표를 넘기지 않고, 필수 과목은 열리지 않을 수 있어 넣지 않는다.
  const place = (item: TRequirementItem, credits: number, afterRank = 0, soon = false) => {
    if (plan.courses.length >= MAX_COURSES) return false;
    const room = (id: string) => (goals[id] ?? 0) - semesterCredits(plan, id);
    const target = plan.semesters
      .filter(({ id }) => {
        if (semesterRank(id) < semesterRank(earliest) || semesterRank(id) <= afterRank || !goals[id]) return false;
        if (semesterCredits(plan, id) + credits > maxCreditsOf(id)) return false;
        return !isSeasonal(id) || (item.kind !== 'REQUIRED' && credits <= room(id));
      })
      .sort((a, b) =>
        soon
          ? semesterRank(a.id) - semesterRank(b.id)
          : room(b.id) - room(a.id) || semesterRank(a.id) - semesterRank(b.id),
      )[0];
    if (!target) return false;
    plan = { ...plan, courses: [...plan.courses, createCourse(item, target.id, credits)] };
    return true;
  };

  const allItems = start.groups.flatMap((group) => group.items);
  const required = allItems.filter(
    ({ item, left }) => item.kind === 'REQUIRED' && left > 0 && !placedCourse(roadmap, source, item.key),
  );
  const isPrerequisite = (key: string) => required.some(({ item }) => item.prerequisiteKeys.includes(key));
  const waiting = [...required].sort((a, b) => Number(isPrerequisite(b.item.key)) - Number(isPrerequisite(a.item.key)));
  // 선이수 과목이 담긴 필수 과목부터 차례로 담는다. 더 담을 수 있는 과목이 없으면 멈춘다.
  for (let progressed = true; progressed; ) {
    progressed = false;
    for (const progress of [...waiting]) {
      const { item } = progress;
      const before = item.prerequisiteKeys.map((key) => placedCourse(roadmap, plan, key));
      if (before.some((course) => !course)) continue;
      const afterRank = Math.max(0, ...before.map((course) => (course ? semesterRank(course.semester) : 0)));
      waiting.splice(waiting.indexOf(progress), 1);
      if (place(item, defaultAmount(progress, amounts), afterRank, isPrerequisite(item.key))) progressed = true;
    }
  }

  const parts = allItems
    .filter(({ item }) => item.kind !== 'REQUIRED')
    .flatMap(({ item, left }) => splitCredits(left).map((credits) => ({ item, credits })))
    .sort((a, b) => b.credits - a.credits);
  for (const { item, credits } of parts) place(item, credits);

  // 영역별 요건을 채워도 졸업 학점이 모자라면 일반교양으로 채운다.
  const liberalArts = allItems.find(({ item }) => item.key === LIBERAL_ARTS_KEY)?.item;
  const short = roadmap.targetCredits - roadmap.earnedCredits - roadmapProgress(roadmap, plan, amounts).planned;
  if (liberalArts) for (const credits of splitCredits(short)) if (!place(liberalArts, credits)) break;

  const end = roadmapProgress(roadmap, plan, amounts);
  return {
    plan,
    added: sumCredits(plan.courses) - sumCredits(source.courses),
    complete: end.left === 0 && end.requiredLeft === 0,
  };
};
