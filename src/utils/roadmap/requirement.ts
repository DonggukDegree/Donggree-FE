/** [수강 로드맵] 담은 과목을 반영한 남은 학점 계산 */
import type {
  TRequirementGroup,
  TRequirementItem,
  TRequirementKind,
  TRoadmap,
  TRoadmapCourse,
  TRoadmapPlan,
} from '@/types/roadmap/TRoadmap';

export const DEFAULT_CREDITS = 3;
export const MIN_COURSE_CREDITS = 1;
export const MAX_COURSE_CREDITS = 4;

const COURSE_TYPE_NAMES: Record<string, string> = {
  COMMON_GENERAL: '공통교양',
  ACADEMIC_FOUNDATION: '학문기초',
  FIRST_MAJOR: '제1전공',
  SECOND_MAJOR: '제2전공',
  LIBERAL_ARTS: '일반교양',
};

export const parseRequirementKey = (key: string) => {
  const [kind = '', courseType = '', ...detail] = key.split(':');
  return { kind: kind.toUpperCase() as TRequirementKind, courseType, detail: detail.join(':') };
};

export const courseTypeName = (courseType: string) => COURSE_TYPE_NAMES[courseType] ?? courseType;

// 이름을 정하지 않은 과목과, 성적표를 다시 올려 사라진 요건에도 쓰는 표시 이름.
export const requirementLabel = (key: string) => {
  const { kind, courseType, detail } = parseRequirementKey(key);
  if (kind === 'REQUIRED') return detail;
  if (kind === 'AREA') return `${detail.split('|').join(', ')} 영역`;
  return courseType.endsWith('_MAJOR') ? '전공 선택' : `${courseTypeName(courseType)} 과목`;
};

export const sumCredits = (courses: TRoadmapCourse[]) => courses.reduce((total, course) => total + course.credits, 0);

export const semesterCredits = (plan: TRoadmapPlan, semesterId: string) =>
  sumCredits(plan.courses.filter((course) => course.semester === semesterId));

export type TItemProgress = { item: TRequirementItem; planned: number; left: number };

export type TGroupProgress = {
  group: TRequirementGroup;
  items: TItemProgress[];
  planned: number;
  before: number; // 계획을 담기 전 남은 학점
  left: number; // 계획까지 반영해 남은 학점
  over: number; // 필요 학점보다 더 담은 학점
  requiredLeft: number; // 아직 담지 않은 필수 과목 수
  requiredCreditsLeft: number;
};

export type TRoadmapProgress = {
  groups: TGroupProgress[];
  planned: number;
  left: number;
  requiredLeft: number;
  onlyRequiredLeft: boolean; // 필요한 학점은 다 채웠고 담지 않은 필수 과목만 남은 상태
};

// 이미 이수했거나 계획에 두 번 담은 과목은 학점을 다시 세지 않는다.
export const excludedCourseIds = (roadmap: Pick<TRoadmap, 'courseResults'>) =>
  new Set(
    roadmap.courseResults
      .filter((result) => result.codeStatus === 'COMPLETED' || result.codeStatus === 'DUPLICATED')
      .map((result) => result.id),
  );

const isInside = (inner: TRequirementItem, outer: TRequirementItem) =>
  outer.kind === 'AREA' &&
  inner !== outer &&
  inner.areaNames.length > 0 &&
  inner.areaNames.every((name) => outer.areaNames.includes(name)) &&
  (inner.kind === 'REQUIRED' || inner.areaNames.length < outer.areaNames.length);

// 필수 과목이 영어 영역에, 과학 영역이 수학·과학 영역에 들어가는 것처럼 겹치는 요건은 바깥 요건에서 한 번만 센다.
const groupProgress = (
  group: TRequirementGroup,
  courses: TRoadmapCourse[],
  amounts: Record<string, number>,
): TGroupProgress => {
  const plannedOf = (key: string) => sumCredits(courses.filter((course) => course.requirementKey === key));
  const items = group.items;
  const childrenOf = (outer: TRequirementItem) => {
    const inside = items.filter((item) => isInside(item, outer));
    return inside.filter((item) => !inside.some((middle) => isInside(item, middle)));
  };
  function leftOf(item: TRequirementItem): number {
    if (item.kind === 'REQUIRED') {
      return courses.some((course) => course.requirementKey === item.key) ? 0 : (amounts[item.key] ?? DEFAULT_CREDITS);
    }
    const covered = childrenOf(item).reduce((total, child) => total + totalOf(child), plannedOf(item.key));
    return Math.max(0, item.remainingCredits - covered);
  }
  // 이 요건과 그 안의 요건에 담았거나 앞으로 담을 학점.
  function totalOf(item: TRequirementItem): number {
    return childrenOf(item).reduce((total, child) => total + totalOf(child), plannedOf(item.key) + leftOf(item));
  }

  const planned = sumCredits(courses);
  const specific = items.filter((item) => item.kind !== 'FREE').map((item) => leftOf(item));
  const specificLeft = specific.reduce((total, left) => total + left, 0);
  const left = Math.max(group.remainingCredits - planned, specificLeft, 0);
  return {
    group,
    items: items
      .map((item) => ({
        item,
        planned: plannedOf(item.key),
        left: item.kind === 'FREE' ? left - specificLeft : leftOf(item),
      }))
      // 필수 과목만으로 채워지는 영역은 따로 담을 것이 없어 숨긴다.
      .filter(({ item, planned: own, left: ownLeft }) => {
        const filledByOthers = item.kind === 'AREA' && own === 0 && ownLeft === 0;
        return !filledByOthers;
      }),
    planned,
    before: group.remainingCredits,
    left,
    over: Math.max(0, planned - group.remainingCredits),
    requiredLeft: items.filter((item) => item.kind === 'REQUIRED' && leftOf(item) > 0).length,
    requiredCreditsLeft: items
      .filter((item) => item.kind === 'REQUIRED')
      .reduce((total, item) => total + leftOf(item), 0),
  };
};

export const roadmapProgress = (
  roadmap: TRoadmap,
  plan: TRoadmapPlan,
  amounts: Record<string, number> = {},
): TRoadmapProgress => {
  const excluded = excludedCourseIds(roadmap);
  const counted = plan.courses.filter((course) => !excluded.has(course.id));
  const groups = roadmap.groups.map((group) =>
    groupProgress(
      group,
      counted.filter((course) => parseRequirementKey(course.requirementKey).courseType === group.courseType),
      amounts,
    ),
  );
  const planned = sumCredits(counted);
  const creditsShort = roadmap.targetCredits - roadmap.earnedCredits - planned;
  const requiredLeft = groups.reduce((total, group) => total + group.requiredLeft, 0);
  const groupLeft = groups.reduce((total, group) => total + group.left, 0);
  return {
    groups,
    planned,
    left: Math.max(groupLeft, creditsShort, 0),
    requiredLeft,
    onlyRequiredLeft:
      requiredLeft > 0 &&
      creditsShort <= 0 &&
      groups.every((group) => group.over === group.planned - group.before && group.left === group.requiredCreditsLeft),
  };
};

export const defaultAmount = ({ item, left }: TItemProgress, amounts: Record<string, number>) =>
  amounts[item.key] ?? (item.kind === 'REQUIRED' || left === 0 ? DEFAULT_CREDITS : Math.min(DEFAULT_CREDITS, left));
