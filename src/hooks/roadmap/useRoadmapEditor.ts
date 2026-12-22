/** [수강 로드맵] 계획 편집 상태와 동작. 학점 계산은 바로 하고, 학수번호와 규칙 확인은 저장 응답으로 받는다. */
import { useState } from 'react';
import { toast } from 'sonner';

import type { TRoadmapAddMethod } from '@/constants/analytics';
import useRoadmapAutosave from '@/hooks/roadmap/useRoadmapAutosave';
import type { TRoadmap, TRoadmapCourse, TRoadmapPlan } from '@/types/roadmap/TRoadmap';
import { trackEvent } from '@/utils/analytics/analytics';
import { autofillPlan, createCourse, MAX_COURSES } from '@/utils/roadmap/autofill';
import { distributeGoals, pinGoal } from '@/utils/roadmap/goal';
import {
  defaultAmount,
  MAX_COURSE_CREDITS,
  MIN_COURSE_CREDITS,
  requirementLabel,
  roadmapProgress,
  semesterCredits,
  type TItemProgress,
} from '@/utils/roadmap/requirement';
import {
  alignSemesters,
  isSeasonal,
  MAX_SEMESTERS,
  maxCreditsOf,
  semesterLabel,
  sortSemesters,
  upcomingSemester,
} from '@/utils/roadmap/semester';

const SEASONAL_DEFAULT_GOAL = 3;

export default function useRoadmapEditor(initial: TRoadmap) {
  const [upcoming] = useState(() => upcomingSemester(new Date()));
  const [evaluated, setEvaluated] = useState(initial);
  const [plan, setPlan] = useState(() => alignSemesters(initial.plan, upcoming));
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const { save, retry, failed } = useRoadmapAutosave(setEvaluated);

  const progress = roadmapProgress(evaluated, plan, amounts);
  const { goals, shortage } = distributeGoals(plan, progress.left, upcoming);

  const change = (next: TRoadmapPlan) => {
    setPlan(next);
    save(next);
  };
  const changeWithUndo = (next: TRoadmapPlan, message: string) => {
    const previous = plan;
    change(next);
    toast.info(message, { action: { label: '되돌리기', onClick: () => change(previous) } });
  };
  const hasRoom = (semester: string, credits: number) => {
    if (semesterCredits(plan, semester) + credits <= maxCreditsOf(semester)) return true;
    toast.info(`${semesterLabel(semester)}에는 최대 ${maxCreditsOf(semester)}학점까지 담을 수 있어요.`);
    return false;
  };

  const amountOf = (row: TItemProgress) => defaultAmount(row, amounts);
  const setAmount = (key: string, credits: number) =>
    setAmounts((current) => ({
      ...current,
      [key]: Math.max(MIN_COURSE_CREDITS, Math.min(MAX_COURSE_CREDITS, credits)),
    }));

  const addCourse = (row: TItemProgress, semester: string, method: TRoadmapAddMethod) => {
    const { item } = row;
    if (item.kind === 'REQUIRED' && plan.courses.some((course) => course.requirementKey === item.key)) return false;
    if (plan.courses.length >= MAX_COURSES) {
      toast.info(`과목은 ${MAX_COURSES}개까지 담을 수 있어요.`);
      return false;
    }
    const credits = amountOf(row);
    if (!hasRoom(semester, credits)) return false;
    change({ ...plan, courses: [...plan.courses, createCourse(item, semester, credits)] });
    // 담고 나면 다음 과목은 남은 학점에 맞춘 기본값부터 다시 고른다.
    setAmounts((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== item.key)));
    trackEvent('roadmap_course_add', { roadmap_add_method: method, roadmap_credits: credits });
    return true;
  };

  const updateCourse = (id: string, patch: Partial<TRoadmapCourse>) => {
    const course = plan.courses.find((candidate) => candidate.id === id);
    if (!course) return;
    const next = { ...course, ...patch };
    const moved = next.semester !== course.semester;
    if (!hasRoom(next.semester, moved ? next.credits : next.credits - course.credits)) return;
    change({ ...plan, courses: plan.courses.map((candidate) => (candidate === course ? next : candidate)) });
  };

  const removeCourse = (id: string) => {
    const course = plan.courses.find((candidate) => candidate.id === id);
    if (!course) return;
    changeWithUndo(
      { ...plan, courses: plan.courses.filter((candidate) => candidate !== course) },
      `${course.name || requirementLabel(course.requirementKey)}, 계획에서 뺐어요.`,
    );
  };

  const canRemoveSemester = (id: string) => {
    const semester = plan.semesters.find((candidate) => candidate.id === id);
    return !!semester && (semester.added || isSeasonal(id)) && semesterCredits(plan, id) === 0;
  };
  const removeSemester = (id: string) => {
    if (!canRemoveSemester(id)) return;
    changeWithUndo(
      { ...plan, semesters: plan.semesters.filter((semester) => semester.id !== id) },
      `${semesterLabel(id)} 학기를 삭제했어요.`,
    );
  };
  const addSemester = (id: string) => {
    if (plan.semesters.some((semester) => semester.id === id)) return;
    if (plan.semesters.length >= MAX_SEMESTERS) {
      toast.info(`학기는 ${MAX_SEMESTERS}개까지 추가할 수 있어요.`);
      return;
    }
    const seasonal = isSeasonal(id);
    const semester = { id, goal: seasonal ? SEASONAL_DEFAULT_GOAL : null, goalOrder: null, added: true };
    change({ ...plan, semesters: sortSemesters([...plan.semesters, semester]) });
  };
  const changeGoal = (id: string, step: 1 | -1) => {
    const goal = (goals[id] ?? 0) + step;
    // 계절학기와 직접 추가한 학기는 목표가 0이 되면 필요 없는 학기로 보고 지운다.
    if (goal <= 0 && canRemoveSemester(id)) removeSemester(id);
    else change({ ...plan, semesters: pinGoal(plan.semesters, id, goal, upcoming) });
  };

  const autofill = () => {
    const result = autofillPlan(evaluated, plan, upcoming, amounts);
    changeWithUndo(
      result.plan,
      result.complete
        ? `남은 요건 ${result.added}학점을 나눠 담았어요.`
        : `${result.added}학점을 담았어요. 나머지는 담을 학기가 부족해요.`,
    );
    trackEvent('roadmap_autofill', { roadmap_credits: result.added });
  };
  const reset = () => {
    changeWithUndo({ ...plan, courses: [] }, '계획을 초기화했어요.');
    trackEvent('roadmap_reset');
  };
  const toggleCheck = (key: string) =>
    change({
      ...plan,
      checkedKeys: plan.checkedKeys.includes(key)
        ? plan.checkedKeys.filter((checked) => checked !== key)
        : [...plan.checkedKeys, key],
    });

  return {
    plan,
    evaluated,
    progress,
    goals,
    shortage,
    upcoming,
    failed,
    retry,
    amountOf,
    setAmount,
    addCourse,
    updateCourse,
    removeCourse,
    canRemoveSemester,
    addSemester,
    removeSemester,
    changeGoal,
    autofill,
    reset,
    toggleCheck,
  };
}

export type TRoadmapEditor = ReturnType<typeof useRoadmapEditor>;
