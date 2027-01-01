/** [학업 정보] 과목 넣기와 바꾸기, 저장할 전체 이력 만들기 검증 */
import { expect, it } from 'vitest';

import type { TEditSemester } from '@/types/report/academicRecordsForm';
import {
  buildCourseUpdate,
  createCourseDraft,
  isSameCourse,
  putCourse,
  removeFromDraft,
} from '@/utils/report/academicRecordsForm';

const course = {
  id: 'a',
  category: '전공',
  courseCode: 'CSE2001',
  courseName: '자료구조',
  credits: 3,
  grade: 'A0',
  area: '',
  retake: 'X' as const,
};
const semester: TEditSemester = { id: 's', name: '2025-1', courses: [course] };

it('id가 있으면 그 과목만 바꾸고 없으면 뒤에 더함', () => {
  expect(putCourse(semester, { ...course, grade: 'A+' }, 'new').courses).toEqual([{ ...course, grade: 'A+' }]);
  const added = putCourse(semester, { ...course, id: undefined, courseName: '운영체제' }, 'new').courses;
  expect(added.map(({ id, courseName }) => [id, courseName])).toEqual([
    ['a', '자료구조'],
    ['new', '운영체제'],
  ]);
});

it('바뀐 값이 있을 때만 다른 과목으로 봄', () => {
  expect(isSameCourse(course, { ...course })).toBe(true);
  expect(isSameCourse(course, { ...course, retake: 'O' })).toBe(false);
});

it('과목 없는 학기는 빼고 전체 이력을 보냄', () => {
  const result = buildCourseUpdate([semester, { id: 'empty', name: '2025-2', courses: [] }]);
  expect(result.ok && result.value.courses.map((item) => item.semester)).toEqual(['2025-1']);
});

const record = {
  id: 101,
  courseType: '전공',
  originalCourseType: null,
  courseName: '자료구조',
  courseCode: 'CSE2001',
  credits: 3,
  grade: 'B0',
  areaName: null,
  retake: false,
};
const initial = [
  { semester: '2025-1', records: [record, { ...record, id: 102, courseCode: 'CSE2002' }] },
  { semester: '2025-2', records: [{ ...record, id: 103, retake: true }] },
];

it('학수번호 수정과 재수강 삭제, 새 과목 추가를 구분한다', () => {
  const draft = removeFromDraft(createCourseDraft(initial), 'semester-1', 'course-1-0');
  const first = draft.semesters[0]!;
  const edited = putCourse(first, { ...first.courses[0]!, courseCode: 'CSE3001' }, 'unused');
  const added = putCourse(edited, { ...course, id: undefined, courseCode: 'CSE4001' }, 'new');
  const result = buildCourseUpdate([added], draft.deletedRecordIds);
  expect(result).toMatchObject({
    ok: true,
    value: {
      deletedRecordIds: [103],
      courses: [{ recordId: 101, courseCode: 'CSE3001' }, { recordId: 102 }, { courseCode: 'CSE4001' }],
    },
  });
  expect(result.ok && result.value.courses[2]).not.toHaveProperty('recordId');
});

it('추가한 과목을 지우면 삭제 번호가 생기지 않고 학기 삭제와 취소도 초안에만 반영한다', () => {
  const draft = createCourseDraft(initial);
  const added = putCourse(draft.semesters[0]!, { ...course, id: undefined }, 'new');
  const removed = removeFromDraft({ ...draft, semesters: [added, ...draft.semesters.slice(1)] }, 'semester-0', 'new');
  expect(removed).toEqual(draft);
  const partial = removeFromDraft(removed, 'semester-0', 'course-0-0');
  const next = removeFromDraft(partial, 'semester-0');
  expect(buildCourseUpdate(next.semesters, next.deletedRecordIds)).toMatchObject({
    ok: true,
    value: { deletedRecordIds: [101, 102], courses: [{ recordId: 103 }] },
  });
  expect(createCourseDraft(initial)).toEqual(draft);
  expect(draft.deletedRecordIds).toEqual([]);
});
