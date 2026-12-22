/** [수강 로드맵] 학기별 목표 학점 자동 분배 */
import type { TRoadmapPlan, TRoadmapSemester } from '@/types/roadmap/TRoadmap';
import { semesterCredits } from '@/utils/roadmap/requirement';
import { isSeasonal, maxCreditsOf, semesterRank } from '@/utils/roadmap/semester';

// 제 몫과 이만큼 차이 나기 전까지 담은 학기는 담은 만큼으로 목표를 확정한다.
const SETTLED_GAP = 3;

export type TGoals = { goals: Record<string, number>; shortage: number };

/**
 * 직접 정한 학기는 그대로 두고 남은 학점을 나머지 학기에 고르게 나눈다.
 * 목표는 담은 학점보다 작아지지 않고, 지난 학기는 담은 만큼만 센다. 상한 때문에 나누지 못한 학점은 shortage로 알린다.
 */
export const distributeGoals = (plan: TRoadmapPlan, leftCredits: number, upcoming: string): TGoals => {
  const goals = new Map<string, number>();
  const goalOf = (id: string) => goals.get(id) ?? 0;
  const creditsOf = (id: string) => semesterCredits(plan, id);
  let pool = leftCredits + plan.semesters.reduce((total, semester) => total + creditsOf(semester.id), 0);
  let open: TRoadmapSemester[] = [];
  for (const semester of plan.semesters) {
    const credits = creditsOf(semester.id);
    const past = semesterRank(semester.id) < semesterRank(upcoming);
    if (past || semester.goal !== null) {
      const goal = past ? credits : Math.max(semester.goal ?? 0, credits);
      goals.set(semester.id, goal);
      pool -= goal;
    } else {
      open.push(semester);
    }
  }
  while (open.length > 1) {
    const share = pool / open.length;
    const fullest = open.reduce((a, b) => (creditsOf(b.id) > creditsOf(a.id) ? b : a));
    const credits = creditsOf(fullest.id);
    if (credits === 0 || credits <= share - SETTLED_GAP) break;
    goals.set(fullest.id, credits);
    pool -= credits;
    open = open.filter((semester) => semester !== fullest);
  }
  for (const semester of open) {
    goals.set(semester.id, creditsOf(semester.id));
    pool -= creditsOf(semester.id);
  }
  while (pool > 0) {
    const target = open
      .filter((semester) => goalOf(semester.id) < maxCreditsOf(semester.id))
      .sort((a, b) => goalOf(a.id) - goalOf(b.id) || semesterRank(a.id) - semesterRank(b.id))[0];
    if (!target) break;
    goals.set(target.id, goalOf(target.id) + 1);
    pool -= 1;
  }
  return { goals: Object.fromEntries(goals), shortage: Math.max(0, pool) };
};

/** 목표를 직접 정한다. 정규학기를 모두 직접 정하면 나눌 곳이 없으므로 가장 먼저 정한 다른 학기를 자동으로 되돌린다. */
export const pinGoal = (
  semesters: TRoadmapSemester[],
  id: string,
  goal: number,
  upcoming: string,
): TRoadmapSemester[] => {
  const order = Math.max(0, ...semesters.map((semester) => semester.goalOrder ?? 0)) + 1;
  const pinned = semesters.map((semester) =>
    semester.id === id
      ? { ...semester, goal: Math.max(0, Math.min(maxCreditsOf(id), goal)), goalOrder: order }
      : semester,
  );
  const regular = pinned.filter(
    (semester) => !isSeasonal(semester.id) && semesterRank(semester.id) >= semesterRank(upcoming),
  );
  if (regular.length < 2 || regular.some((semester) => semester.goal === null)) return pinned;
  const oldest = regular
    .filter((semester) => semester.id !== id)
    .reduce((a, b) => ((a.goalOrder ?? 0) <= (b.goalOrder ?? 0) ? a : b));
  return pinned.map((semester) => (semester === oldest ? { ...semester, goal: null, goalOrder: null } : semester));
};
