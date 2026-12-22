/** [수강 로드맵] 계획 편집 상태와 동작. 학점 계산은 바로 하고, 학수번호와 규칙 확인은 저장 응답으로 받는다. */
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import type { TRoadmapAddMethod } from '@/constants/analytics';
import useRoadmapAutosave from '@/hooks/roadmap/useRoadmapAutosave';
import { useAuthStore } from '@/stores/authStore';
import type { TRecommendedCourse, TRoadmap, TRoadmapCourse, TRoadmapPlan } from '@/types/roadmap/TRoadmap';
import { trackEvent } from '@/utils/analytics/analytics';
import { getMemberIdFromAccessToken } from '@/utils/auth/authRole';
import { autofillPlan, createCourse, MAX_COURSES } from '@/utils/roadmap/autofill';
import { distributeGoals, pinGoal } from '@/utils/roadmap/goal';
import { placeRecommendedCourse } from '@/utils/roadmap/recommendation';
import {
  defaultAmount,
  MAX_COURSE_CREDITS,
  MIN_COURSE_CREDITS,
  placedCourse,
  requirementLabel,
  roadmapProgress,
  semesterCredits,
  type TItemProgress,
} from '@/utils/roadmap/requirement';
import { getUnsavedPlan } from '@/utils/roadmap/saveQueue';
import {
  alignSemesters,
  earliestSemester,
  isSeasonal,
  MAX_SEMESTERS,
  maxCreditsOf,
  remainingSemesters,
  semesterLabel,
  semesterRank,
  sortSemesters,
  upcomingSemester,
} from '@/utils/roadmap/semester';

const SEASONAL_DEFAULT_GOAL = 3;

export default function useRoadmapEditor(initial: TRoadmap) {
  const [period] = useState(() => {
    const today = new Date();
    return {
      upcoming: upcomingSemester(today),
      earliest: earliestSemester(today),
      remaining: remainingSemesters(
        initial.completedSemesters,
        roadmapProgress(initial, { ...initial.plan, courses: [] }).left,
      ),
    };
  });
  const { upcoming, earliest, remaining } = period;
  const [owner] = useState(() => getMemberIdFromAccessToken(useAuthStore.getState().accessToken));
  const [unsaved] = useState(() => getUnsavedPlan(owner));
  const [evaluated, setEvaluated] = useState(initial);
  const [plan, setPlan] = useState(() => alignSemesters(unsaved ?? initial.plan, period));
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const { save, retry, failed } = useRoadmapAutosave(owner, unsaved, setEvaluated);
  const undoToast = useRef<string | number | undefined>(undefined);

  const progress = roadmapProgress(evaluated, plan, amounts);
  const { goals, shortage } = distributeGoals(plan, progress.left, earliest);

  // 되돌리기는 바로 앞의 동작만 되돌린다. 다른 수정을 하거나 화면을 나가면 그 수정까지 지우지 않게 안내를 닫는다.
  const closeUndo = () => {
    if (undoToast.current !== undefined) toast.dismiss(undoToast.current);
    undoToast.current = undefined;
  };
  useEffect(() => closeUndo, []);

  const change = (next: TRoadmapPlan) => {
    closeUndo();
    setPlan(next);
    save(next);
  };
  const changeWithUndo = (next: TRoadmapPlan, message: string) => {
    const previous = plan;
    change(next);
    undoToast.current = toast.info(message, { action: { label: '되돌리기', onClick: () => change(previous) } });
  };
  const isPast = (semester: string) => semesterRank(semester) < semesterRank(earliest);
  const hasOpenSemester = plan.semesters.some((semester) => !isPast(semester.id));
  const hasRoom = (semester: string, credits: number) => {
    if (!hasOpenSemester) {
      toast.info('먼저 학기를 추가해 주세요.');
      return false;
    }
    if (isPast(semester)) {
      toast.info('지난 학기에는 담을 수 없어요.');
      return false;
    }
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
    if (item.kind === 'REQUIRED' && placedCourse(evaluated, plan, item.key)) return false;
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

  const addRecommended = (course: TRecommendedCourse, semester: string) => {
    const item = evaluated.groups
      .flatMap((group) => group.items)
      .find((candidate) => candidate.key === course.requirementKey);
    const { plan: next, moved } = placeRecommendedCourse(plan, semester, course, {
      goal: goals[semester] ?? 0,
      isOpen: (id) => !isPast(id),
      item,
    });
    if (next.courses.length > MAX_COURSES) {
      toast.info(`과목은 ${MAX_COURSES}개까지 담을 수 있어요.`);
      return;
    }
    const added = semesterCredits(next, semester) - semesterCredits(plan, semester);
    if (added > 0 && !hasRoom(semester, added)) return;
    if (moved) {
      const label = requirementLabel(moved.requirementKey);
      changeWithUndo(next, `${course.name} 과목을 담고, ${label}은 ${semesterLabel(moved.semester)} 학기로 옮겼어요.`);
    } else change(next);
    trackEvent('roadmap_course_add', { roadmap_add_method: 'recommend', roadmap_credits: course.credits });
  };

  const updateCourse = (id: string, patch: Partial<TRoadmapCourse>) => {
    const course = plan.courses.find((candidate) => candidate.id === id);
    if (!course) return;
    const next = { ...course, ...patch };
    const moved = next.semester !== course.semester;
    const added = moved ? next.credits : next.credits - course.credits;
    if (added > 0 && !hasRoom(next.semester, added)) return;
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
    // 졸업까지 남은 학기는 다시 채워지므로 지우지 않고, 쉬면 목표를 0으로 둔다.
    const kept = id === upcoming && remaining > 0;
    return !!semester && !kept && (semester.added || isSeasonal(id)) && semesterCredits(plan, id) === 0;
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
  const changeGoal = (id: string, value: number) => {
    const credits = semesterCredits(plan, id);
    if (value < credits) toast.info(`이미 ${credits}학점을 담아서 그보다 낮출 수 없어요.`);
    const goal = Math.max(value, credits);
    if (goal === goals[id]) return;
    // 계절학기와 직접 추가한 학기는 목표가 0이 되면 필요 없는 학기로 보고 지운다.
    if (goal <= 0 && canRemoveSemester(id)) removeSemester(id);
    else change({ ...plan, semesters: pinGoal(plan.semesters, id, goal, earliest) });
  };

  const autofill = () => {
    if (!hasOpenSemester) {
      toast.info('먼저 학기를 추가해 주세요.');
      return;
    }
    const result = autofillPlan(evaluated, plan, earliest, amounts);
    changeWithUndo(
      result.plan,
      result.complete
        ? `남은 요건 ${result.added}학점을 나눠 담았어요.`
        : `${result.added}학점을 담았어요. 나머지는 담을 학기가 부족해요.`,
    );
    trackEvent('roadmap_autofill', { roadmap_credits: result.added });
  };
  const reset = () => {
    changeWithUndo(alignSemesters({ ...plan, courses: [] }, period), '계획을 초기화했어요.');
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
    earliest,
    isPast,
    hasOpenSemester,
    failed,
    retry,
    amountOf,
    setAmount,
    addCourse,
    addRecommended,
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
