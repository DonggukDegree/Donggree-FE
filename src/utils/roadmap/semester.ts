/** [수강 로드맵] 학기 순서와 이름. 겨울 계절학기는 같은 해 2학기 뒤, 다음 해 1학기 앞이다. */
import type { TRoadmapPlan, TRoadmapSemester } from '@/types/roadmap/TRoadmap';

const TERM_ORDER: Record<string, number> = { '1': 1, '하': 2, '2': 3, '동': 4 };
const TERM_LABEL: Record<string, string> = { 하: '여름', 동: '겨울' };
const DEFAULT_SEMESTER_COUNT = 3;

export const REGULAR_MAX_CREDITS = 24;
export const SEASONAL_MAX_CREDITS = 6;
export const MAX_SEMESTERS = 20;

const split = (id: string) => {
  const [year = '', term = ''] = id.split('-');
  return { year: Number(year), term };
};

export const semesterRank = (id: string) => {
  const { year, term } = split(id);
  return year * 10 + (TERM_ORDER[term] ?? 0);
};

export const semesterLabel = (id: string) => {
  const { year, term } = split(id);
  return `${year}-${TERM_LABEL[term] ?? term}`;
};

export const isSeasonal = (id: string) => split(id).term in TERM_LABEL;
export const maxCreditsOf = (id: string) => (isSeasonal(id) ? SEASONAL_MAX_CREDITS : REGULAR_MAX_CREDITS);

// 다음에 수강신청할 정규학기. 3~8월은 그해 2학기, 9~12월은 다음 해 1학기, 1~2월은 그해 1학기.
export const upcomingSemester = (today: Date) => {
  const month = today.getMonth() + 1;
  if (month <= 2) return `${today.getFullYear()}-1`;
  return month <= 8 ? `${today.getFullYear()}-2` : `${today.getFullYear() + 1}-1`;
};

// 아직 들을 수 있는 가장 이른 학기. 이보다 앞은 지난 학기다. 여름은 6월까지, 겨울은 12월까지 계획할 수 있다.
export const earliestSemester = (today: Date) => {
  const month = today.getMonth() + 1;
  if (month >= 3 && month <= 6) return `${today.getFullYear()}-하`;
  if (month >= 9) return `${today.getFullYear()}-동`;
  return upcomingSemester(today);
};

export const followingRegularSemester = (id: string) => {
  const { year, term } = split(id);
  return term === '1' || term === '하' ? `${year}-2` : `${year + 1}-1`;
};

const defaultSemester = (id: string): TRoadmapSemester => ({ id, goal: null, goalOrder: null, added: false });

export const sortSemesters = (semesters: TRoadmapSemester[]) =>
  [...semesters].sort((a, b) => semesterRank(a.id) - semesterRank(b.id));

// 저장한 계획을 오늘 기준으로 맞춘다. 지난 학기는 담은 과목이 있을 때만 남기고, 앞으로 들을 정규학기가 없으면 새로 만든다.
export const alignSemesters = (plan: TRoadmapPlan, upcoming: string, earliest = upcoming): TRoadmapPlan => {
  const kept = plan.semesters.filter(
    (semester) =>
      semesterRank(semester.id) >= semesterRank(earliest) ||
      plan.courses.some((course) => course.semester === semester.id),
  );
  if (!kept.some((semester) => !isSeasonal(semester.id) && semesterRank(semester.id) >= semesterRank(upcoming))) {
    let id = upcoming;
    for (let count = 0; count < DEFAULT_SEMESTER_COUNT; count += 1) {
      kept.push(defaultSemester(id));
      id = followingRegularSemester(id);
    }
  } else if (!kept.some((semester) => semester.id === upcoming)) {
    kept.push(defaultSemester(upcoming));
  }
  return { ...plan, semesters: sortSemesters(kept) };
};

// 추가할 정규학기. 가운데 학기를 지웠으면 빈 학기부터 채운다.
export const nextRegularSemester = (semesters: TRoadmapSemester[], upcoming: string) => {
  let id = upcoming;
  while (semesters.some((semester) => semester.id === id)) id = followingRegularSemester(id);
  return id;
};

// 추가할 수 있는 계절학기. 계획에 있는 해의 여름과 겨울 중 지나지 않았고 아직 없는 것.
export const seasonalOptions = (semesters: TRoadmapSemester[], earliest: string) =>
  [...new Set([earliest, ...semesters.map((semester) => semester.id)].map((id) => split(id).year))]
    .sort()
    .flatMap((year) => [`${year}-하`, `${year}-동`])
    .filter((id) => semesterRank(id) >= semesterRank(earliest) && !semesters.some((semester) => semester.id === id));
