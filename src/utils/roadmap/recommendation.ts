/** [수강 로드맵] 같은 학과 학생들이 많이 들은 과목을 학기 카드에 맞추고 계획에 담는 계산 */
import type {
  TRecommendedCourse,
  TRequirementItem,
  TRoadmapCourse,
  TRoadmapPlan,
  TRoadmapRecommendations,
} from '@/types/roadmap/TRoadmap';
import { createCourse } from '@/utils/roadmap/autofill';
import { parseRequirementKey, semesterCredits } from '@/utils/roadmap/requirement';
import { isSeasonal, maxCreditsOf, semesterRank } from '@/utils/roadmap/semester';

const NAME_MAX_LENGTH = 50;

/** 이 학기가 몇 번째 정규학기인지. 쉬는 학기는 건너뛰고, 지난 학기와 계절학기, 쉬는 학기는 null이다. */
export const semesterNumber = (
  plan: TRoadmapPlan,
  goals: Record<string, number>,
  semesterId: string,
  upcoming: string,
  nextNumber: number,
) => {
  const attending = plan.semesters
    .map((semester) => semester.id)
    .filter((id) => !isSeasonal(id) && semesterRank(id) >= semesterRank(upcoming) && (goals[id] ?? 0) > 0);
  const index = attending.indexOf(semesterId);
  return index < 0 ? null : nextNumber + index;
};

const isRequired = (course: TRecommendedCourse) => parseRequirementKey(course.requirementKey).kind === 'REQUIRED';

const isPlanned = (plan: TRoadmapPlan, course: TRecommendedCourse) =>
  plan.courses.some(
    (planned) =>
      planned.courseCode === course.courseCode ||
      (isRequired(course) && planned.requirementKey === course.requirementKey),
  );

/** 아직 담지 않은 추천 과목. 3명 이상 들은 과목이 하나도 없는 학기는 null이다. */
export const recommendedCourses = (recommendations: TRoadmapRecommendations, plan: TRoadmapPlan, number: number) => {
  const semester = recommendations.semesters.find((candidate) => candidate.number === number);
  return semester ? semester.courses.filter((course) => !isPlanned(plan, course)) : null;
};

// 자동으로 나눴거나 요건만 담아 두고 아직 과목을 정하지 않은 자리.
const isUndecided = (course: TRoadmapCourse) =>
  !course.name && !course.courseCode && parseRequirementKey(course.requirementKey).kind !== 'REQUIRED';

type TPlaceOptions = {
  goal: number; // 이 학기의 목표 학점
  isOpen: (semesterId: string) => boolean; // 아직 담을 수 있는 학기인지
  item?: TRequirementItem; // 필수 과목이면 남은 요건에 보이는 이름을 쓴다
};

/**
 * 추천 과목을 담은 계획. 과목을 정하지 않은 같은 요건의 자리가 있으면 새로 더하지 않고 그 자리를 채운다.
 * 자리가 다른 학기에 있어 이 학기로 가져오면 목표를 넘을 수 있으므로, 이 학기의 정하지 않은 과목을 그 학기로 보낸다.
 * 학점 상한은 부르는 쪽에서 확인한다.
 *
 * @returns moved 다른 학기로 보낸 과목(보낸 뒤의 값). 없으면 undefined
 */
export const placeRecommendedCourse = (
  plan: TRoadmapPlan,
  semesterId: string,
  course: TRecommendedCourse,
  { goal, isOpen, item }: TPlaceOptions,
): { plan: TRoadmapPlan; moved?: TRoadmapCourse } => {
  const { kind } = parseRequirementKey(course.requirementKey);
  if (kind === 'REQUIRED') {
    const required = { key: course.requirementKey, kind, name: item?.name ?? course.name };
    return { plan: { ...plan, courses: [...plan.courses, createCourse(required, semesterId, course.credits)] } };
  }
  const chosen = {
    semester: semesterId,
    name: course.name.slice(0, NAME_MAX_LENGTH),
    courseCode: course.courseCode,
    credits: course.credits,
  };
  const slots = plan.courses.filter(
    (planned) => isUndecided(planned) && planned.requirementKey === course.requirementKey && isOpen(planned.semester),
  );
  const slot = slots.find((planned) => planned.semester === semesterId) ?? slots[0];
  if (!slot) {
    const created = createCourse({ key: course.requirementKey, kind, name: '' }, semesterId, course.credits);
    return { plan: { ...plan, courses: [...plan.courses, { ...created, ...chosen }] } };
  }

  const filled = {
    ...plan,
    courses: plan.courses.map((planned) => (planned === slot ? { ...slot, ...chosen } : planned)),
  };
  const over = semesterCredits(filled, semesterId) - goal;
  if (slot.semester === semesterId || over <= 0) return { plan: filled };
  const room = maxCreditsOf(slot.semester) - semesterCredits(filled, slot.semester);
  const leaving = filled.courses
    .filter(
      (planned) =>
        planned.semester === semesterId && isUndecided(planned) && planned.credits >= over && planned.credits <= room,
    )
    .sort((a, b) => a.credits - b.credits)[0];
  if (!leaving) return { plan: filled };
  const moved = { ...leaving, semester: slot.semester };
  return {
    plan: { ...filled, courses: filled.courses.map((planned) => (planned === leaving ? moved : planned)) },
    moved,
  };
};
