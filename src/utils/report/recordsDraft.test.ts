/** [학업 정보] 과목 넣기와 바꾸기, 저장할 전체 이력 만들기 검증 */
import { expect, it } from 'vitest';

import type { TEditSemester } from '@/types/report/academicRecordsForm';
import { buildCourseUpdate, isSameCourse, putCourse } from '@/utils/report/academicRecordsForm';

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
