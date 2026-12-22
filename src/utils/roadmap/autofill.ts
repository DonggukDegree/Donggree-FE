/** [수강 로드맵] 남은 요건을 학기마다 나눠 담기 */
import type { TRequirementItem, TRoadmap, TRoadmapCourse, TRoadmapPlan } from '@/types/roadmap/TRoadmap';
import { distributeGoals } from '@/utils/roadmap/goal';
import {
  DEFAULT_CREDITS,
  defaultAmount,
  parseRequirementKey,
  placedCourse,
  roadmapProgress,
  semesterCredits,
  sumCredits,
} from '@/utils/roadmap/requirement';
import { isSeasonal, maxCreditsOf, semesterRank, sortSemesters } from '@/utils/roadmap/semester';
import { createUuid } from '@/utils/uuid';

export const MAX_COURSES = 150;
const LIBERAL_ARTS_KEY = 'free:LIBERAL_ARTS';

export const createCourse = (
  item: Pick<TRequirementItem, 'key' | 'kind' | 'name'>,
  semester: string,
  credits: number,
): TRoadmapCourse => ({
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

type TUnit = { item: TRequirementItem; credits: number };

/**
 * 남은 요건을 앞 학기부터 채운다.
 * 1. 다른 필수 과목의 선이수 과목은 가장 이른 학기에 담는다.
 * 2. 공통교양을 앞 학기에 몰아 담고, 남은 자리에 학문기초와 전공을 학점이 같아지도록 번갈아 담는다.
 * 3. 학기 목표에 딱 맞지 않아 남은 과목은 자리가 가장 많은 학기에 담는다.
 * 4. 그래도 졸업 학점이 모자라면 일반교양으로 채운다.
 */
export const autofillPlan = (
  roadmap: TRoadmap,
  source: TRoadmapPlan,
  earliest: string,
  amounts: Record<string, number> = {},
): TAutofillResult => {
  const start = roadmapProgress(roadmap, source, amounts);
  const { goals } = distributeGoals(source, start.left, earliest);
  // 지난 학기와 쉬는 학기에는 담지 않는다.
  const semesters = sortSemesters(source.semesters)
    .map(({ id }) => id)
    .filter((id) => semesterRank(id) >= semesterRank(earliest) && goals[id]);
  let plan = source;

  const roomOf = (id: string) => (goals[id] ?? 0) - semesterCredits(plan, id);
  const canTake = ({ item, credits }: TUnit, id: string) => {
    if (plan.courses.length >= MAX_COURSES || semesterCredits(plan, id) + credits > maxCreditsOf(id)) return false;
    // 계절학기는 목표를 넘기지 않고, 필수 과목은 열리지 않을 수 있어 넣지 않는다.
    if (isSeasonal(id) && (item.kind === 'REQUIRED' || credits > roomOf(id))) return false;
    return item.prerequisiteKeys.every((key) => {
      const before = placedCourse(roadmap, plan, key);
      return before && semesterRank(before.semester) < semesterRank(id);
    });
  };
  const fits = (unit: TUnit, id: string) => unit.credits <= roomOf(id) && canTake(unit, id);
  const add = ({ item, credits }: TUnit, id: string) => {
    plan = { ...plan, courses: [...plan.courses, createCourse(item, id, credits)] };
  };

  // 이수구분별로 아직 담지 않은 과목. 필수 과목이 앞에 온다.
  const queueOf = (...courseTypes: string[]): TUnit[] => {
    const rows = start.groups
      .filter(({ group }) => courseTypes.includes(group.courseType))
      .flatMap((group) => group.items);
    return [
      ...rows
        .filter(({ item, left }) => item.kind === 'REQUIRED' && left > 0 && !placedCourse(roadmap, source, item.key))
        .map((row) => ({ item: row.item, credits: defaultAmount(row, amounts) })),
      ...rows
        .filter(({ item }) => item.kind !== 'REQUIRED')
        .flatMap(({ item, left }) => splitCredits(left).map((credits) => ({ item, credits }))),
    ];
  };
  const general = queueOf('COMMON_GENERAL');
  const foundation = queueOf('ACADEMIC_FOUNDATION');
  const major = queueOf('FIRST_MAJOR', 'SECOND_MAJOR');
  const liberalArts = queueOf('LIBERAL_ARTS');

  // 담을 수 있는 과목이 없어질 때까지 고른 학기에 담는다. 선이수 과목이 담기면 다음 과목도 담을 수 있게 된다.
  const placeAll = (queue: TUnit[], pick: (unit: TUnit) => string | undefined) => {
    for (let progressed = true; progressed; ) {
      progressed = false;
      for (const unit of [...queue]) {
        const id = pick(unit);
        if (id) {
          add(unit, id);
          queue.splice(queue.indexOf(unit), 1);
          progressed = true;
        }
      }
    }
  };
  const roomiest = (unit: TUnit) =>
    semesters
      .filter((id) => canTake(unit, id))
      .sort((a, b) => roomOf(b) - roomOf(a) || semesterRank(a) - semesterRank(b))[0];

  const prerequisiteKeys = new Set(
    [...general, ...foundation, ...major, ...liberalArts].flatMap(({ item }) => item.prerequisiteKeys),
  );
  for (const queue of [general, foundation, major, liberalArts]) {
    placeAll(queue, (unit) =>
      prerequisiteKeys.has(unit.item.key)
        ? (semesters.find((id) => fits(unit, id)) ?? semesters.find((id) => canTake(unit, id)))
        : undefined,
    );
  }

  const takeFirst = (queue: TUnit[], id: string) => {
    const index = queue.findIndex((unit) => fits(unit, id));
    const [unit] = index < 0 ? [] : queue.splice(index, 1);
    if (unit) add(unit, id);
    return !!unit;
  };
  const creditsIn = (id: string, isType: (courseType: string) => boolean) =>
    sumCredits(
      plan.courses.filter(
        (course) => course.semester === id && isType(parseRequirementKey(course.requirementKey).courseType),
      ),
    );
  const takeFoundationOrMajor = (id: string) => {
    const gap =
      creditsIn(id, (type) => type === 'ACADEMIC_FOUNDATION') - creditsIn(id, (type) => type.endsWith('_MAJOR'));
    // 학점이 같으면 더 많이 남은 쪽부터 담는다.
    const foundationFirst = gap === 0 ? foundation.length > major.length : gap < 0;
    const [first, second] = foundationFirst ? [foundation, major] : [major, foundation];
    return takeFirst(first, id) || takeFirst(second, id);
  };
  for (const id of semesters) {
    while (takeFirst(general, id));
    while (takeFoundationOrMajor(id));
  }
  for (const queue of [general, foundation, major, liberalArts]) placeAll(queue, roomiest);

  const extra = start.groups.flatMap((group) => group.items).find(({ item }) => item.key === LIBERAL_ARTS_KEY)?.item;
  const short = roadmap.targetCredits - roadmap.earnedCredits - roadmapProgress(roadmap, plan, amounts).planned;
  if (extra)
    placeAll(
      splitCredits(short).map((credits) => ({ item: extra, credits })),
      roomiest,
    );

  const end = roadmapProgress(roadmap, plan, amounts);
  return {
    plan,
    added: sumCredits(plan.courses) - sumCredits(source.courses),
    complete: end.left === 0 && end.requiredLeft === 0,
  };
};
