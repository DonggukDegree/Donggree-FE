/**
 * [학업 정보 > 새 디자인] 수강 이력 초안
 * 편집 모드 없이 처음 고치는 순간 서버 데이터를 복사해 초안을 만든다. 저장하면 전체를 한 번에 보내고, 되돌리면 초안을 버린다.
 */
import { useRef } from 'react';
import { toast } from 'sonner';

import useCourseDraft from '@/hooks/report/useCourseDraft';
import useUpdateCourses from '@/hooks/report/useUpdateCourses';
import type { TEditSemester } from '@/types/report/academicRecordsForm';
import type { TGetUserReportsResult } from '@/types/report/TGetUserReports';
import { trackEvent } from '@/utils/analytics/analytics';
import { buildCourseUpdate, putCourse, type TCourseInput, toEditSemesters } from '@/utils/report/academicRecordsForm';

export default function useRecordsDraft(data: TGetUserReportsResult) {
  const { draft, change, reset, removeSemester, removeCourse } = useCourseDraft(data.courses);
  const nextId = useRef(0);
  const { mutate, isPending: isSaving } = useUpdateCourses();
  const semesters = draft?.semesters ?? toEditSemesters(data.courses);

  const changeSemester = (semesterId: string, update: (semester: TEditSemester) => TEditSemester) =>
    change((prev) => prev.map((semester) => (semester.id === semesterId ? update(semester) : semester)));

  const addSemester = (name: string) => {
    const id = `new-semester-${nextId.current++}`;
    change((prev) => [...prev, { id, name, courses: [] }]);
    return id;
  };

  /** 이미 있는 과목이면 바꾸고, id가 없으면 그 학기에 새로 넣는다. */
  const saveCourse = (semesterId: string, course: TCourseInput) => {
    const newId = `new-course-${nextId.current++}`;
    changeSemester(semesterId, (semester) => putCourse(semester, course, newId));
  };

  const submit = () => {
    if (!draft) return;
    const result = buildCourseUpdate(draft.semesters, draft.deletedRecordIds);
    if (!result.ok) {
      if (result.error) toast.error(result.error);
      trackEvent('error_shown', { error_source: 'academic_records', code: 'VALIDATION_ERROR', status: 0 });
      return;
    }
    mutate(result.value, { onSuccess: reset });
  };

  return {
    semesters,
    isDirty: draft !== null,
    isSaving,
    addSemester,
    renameSemester: (id: string, name: string) => changeSemester(id, (semester) => ({ ...semester, name })),
    removeSemester,
    saveCourse,
    removeCourse,
    reset,
    submit,
  };
}
