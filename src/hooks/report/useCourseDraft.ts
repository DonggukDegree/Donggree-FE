/** [학업 정보] 두 편집 화면이 같은 초안에 과목 목록과 삭제 내역을 함께 보관한다. */
import { useState } from 'react';

import type { TEditSemester } from '@/types/report/academicRecordsForm';
import type { TSemesterCourses } from '@/types/report/TGetUserReports';
import { createCourseDraft, removeFromDraft, type TCourseDraft } from '@/utils/report/academicRecordsForm';

export default function useCourseDraft(courses: TSemesterCourses[]) {
  const [draft, setDraft] = useState<TCourseDraft | null>(null);
  const change = (update: (semesters: TEditSemester[]) => TEditSemester[]) =>
    setDraft((prev) => {
      const current = prev ?? createCourseDraft(courses);
      return { ...current, semesters: update(current.semesters) };
    });
  const remove = (semesterId: string, courseId?: string) =>
    setDraft((prev) => removeFromDraft(prev ?? createCourseDraft(courses), semesterId, courseId));

  return {
    draft,
    change,
    start: () => setDraft(createCourseDraft(courses)),
    reset: () => setDraft(null),
    removeSemester: (id: string) => remove(id),
    removeCourse: (semesterId: string, courseId: string) => remove(semesterId, courseId),
  };
}
