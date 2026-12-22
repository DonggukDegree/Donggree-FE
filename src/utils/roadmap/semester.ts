/** [수강 로드맵] 학기 순서와 이름. 겨울 계절학기는 같은 해 2학기 뒤, 다음 해 1학기 앞이다. */
import type { TRoadmapPlan, TRoadmapSemester } from '@/types/roadmap/TRoadmap';

const TERM_ORDER: Record<string, number> = { '1': 1, '하': 2, '2': 3, '동': 4 };
const TERM_LABEL: Record<string, string> = { 하: '여름', 동: '겨울' };
const GRADUATION_SEMESTERS = 8;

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

// 계획을 시작할 학기. 신입생은 입학하는 1학기부터 세우고, 재학생은 오늘 날짜에 맞춘다.
export const planningStart = (today: Date, freshmanYear?: number) =>
  freshmanYear
    ? { upcoming: `${freshmanYear}-1`, earliest: `${freshmanYear}-1` }
    : { upcoming: upcomingSemester(today), earliest: earliestSemester(today) };

export const followingRegularSemester = (id: string) => {
  const { year, term } = split(id);
  return term === '1' || term === '하' ? `${year}-2` : `${year + 1}-1`;
};

export const sortSemesters = (semesters: TRoadmapSemester[]) =>
  [...semesters].sort((a, b) => semesterRank(a.id) - semesterRank(b.id));

// 추가할 정규학기. 가운데 학기를 지웠으면 빈 학기부터 채운다.
export const nextRegularSemester = (semesters: TRoadmapSemester[], upcoming: string) => {
  let id = upcoming;
  while (semesters.some((semester) => semester.id === id)) id = followingRegularSemester(id);
  return id;
};

// 기본으로 보여 줄 정규학기 수. 8학기까지 남은 만큼이고, 8학기를 넘겨도 남은 학점이 있으면 한 학기는 보여 준다.
// 요건을 모두 채운 학생은 초과학기를 직접 추가한다.
export const remainingSemesters = (completed: number, leftCredits: number) =>
  leftCredits > 0 ? Math.max(1, GRADUATION_SEMESTERS - completed) : 0;

type TAlignOptions = { upcoming: string; earliest: string; remaining: number };

// 저장한 계획을 오늘 기준으로 맞춘다. 지난 학기는 담은 과목이 있을 때만 남기고, 기본 학기 수만큼 정규학기를 채운다.
// 기본 학기가 필요 없는 학생에게는 예전에 자동으로 만든 빈 학기도 보여 주지 않는다.
export const alignSemesters = (plan: TRoadmapPlan, { upcoming, earliest, remaining }: TAlignOptions): TRoadmapPlan => {
  const semesters = plan.semesters.filter(
    (semester) =>
      (semesterRank(semester.id) >= semesterRank(earliest) && (remaining > 0 || semester.added)) ||
      plan.courses.some((course) => course.semester === semester.id),
  );
  const ahead = semesters.filter(({ id }) => !isSeasonal(id) && semesterRank(id) >= semesterRank(upcoming));
  for (let count = ahead.length; count < remaining; count += 1) {
    semesters.push({ id: nextRegularSemester(semesters, upcoming), goal: null, goalOrder: null, added: false });
  }
  return { ...plan, semesters: sortSemesters(semesters) };
};

// 추가할 수 있는 계절학기. 계획에 있는 해의 여름과 겨울 중 지나지 않았고 아직 없는 것.
export const seasonalOptions = (semesters: TRoadmapSemester[], earliest: string) =>
  [...new Set([earliest, ...semesters.map((semester) => semester.id)].map((id) => split(id).year))]
    .sort()
    .flatMap((year) => [`${year}-하`, `${year}-동`])
    .filter((id) => semesterRank(id) >= semesterRank(earliest) && !semesters.some((semester) => semester.id === id));
