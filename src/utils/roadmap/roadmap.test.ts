/** [수강 로드맵] 남은 학점, 목표 분배, 자동 나누기, 학기 정리, 학수번호 안내 검증 */
import { describe, expect, it } from 'vitest';

import type {
  TCourseResult,
  TRequirementItem,
  TRoadmap,
  TRoadmapPlan,
  TRoadmapRecommendations,
} from '@/types/roadmap/TRoadmap';
import { autofillPlan } from '@/utils/roadmap/autofill';
import { courseCodeHint, normalizeCourseCode } from '@/utils/roadmap/courseCode';
import { distributeGoals, pinGoal } from '@/utils/roadmap/goal';
import { placeRecommendedCourse, recommendedCourses, semesterNumber } from '@/utils/roadmap/recommendation';
import { requirementLabel, roadmapProgress, semesterCredits } from '@/utils/roadmap/requirement';
import {
  alignSemesters,
  earliestSemester,
  nextRegularSemester,
  planningStart,
  remainingSemesters,
  seasonalOptions,
  semesterRank,
  upcomingSemester,
} from '@/utils/roadmap/semester';

const UPCOMING = '2027-1';
const EMPTY: TRoadmapPlan = { semesters: [], courses: [], checkedKeys: [] };
const align = (source: TRoadmapPlan, upcoming = UPCOMING, remaining = 3, earliest = upcoming) =>
  alignSemesters(source, { upcoming, earliest, remaining });

const item = (key: string, patch: Partial<TRequirementItem> = {}): TRequirementItem => ({
  key,
  kind: key.startsWith('required') ? 'REQUIRED' : key.startsWith('area') ? 'AREA' : 'FREE',
  name: key,
  remainingCredits: 0,
  areaNames: [],
  prerequisiteKeys: [],
  ...patch,
});

const EAS1 = item('required:COMMON_GENERAL:RGC1080', { areaNames: ['영어'] });
const EAS2 = item('required:COMMON_GENERAL:RGC1081', { areaNames: ['영어'], prerequisiteKeys: [EAS1.key] });
const LEADERSHIP = item('area:COMMON_GENERAL:리더십', { remainingCredits: 2, areaNames: ['리더십'] });
const MAJOR = item('free:FIRST_MAJOR');
const LIBERAL = item('free:LIBERAL_ARTS');

const roadmap = (patch: Partial<TRoadmap> = {}): TRoadmap => ({
  plan: EMPTY,
  earnedCredits: 88,
  targetCredits: 130,
  completedSemesters: 5,
  groups: [
    {
      courseType: 'COMMON_GENERAL',
      name: '공통교양',
      remainingCredits: 8,
      items: [EAS1, EAS2, LEADERSHIP, item('free:COMMON_GENERAL')],
    },
    { courseType: 'FIRST_MAJOR', name: '제1전공', remainingCredits: 30, items: [MAJOR] },
    { courseType: 'LIBERAL_ARTS', name: '일반교양', remainingCredits: 0, items: [LIBERAL] },
  ],
  checks: [],
  courseResults: [],
  accuracyWarning: false,
  freshman: null,
  ...patch,
});

const plan = (...courses: [key: string, semester: string, credits: number][]): TRoadmapPlan => ({
  ...align(EMPTY),
  courses: courses.map(([requirementKey, semester, credits], index) => ({
    id: `c${index}`,
    requirementKey,
    semester,
    name: '',
    courseCode: '',
    alternative: '',
    credits,
    english: false,
  })),
});

describe('학기', () => {
  it.each([
    ['2026-12-22', '2027-1'],
    ['2027-02-28', '2027-1'],
    ['2027-03-01', '2027-2'],
    ['2027-08-31', '2027-2'],
    ['2027-09-01', '2028-1'],
  ])('%s에 다음으로 신청할 학기는 %s', (today, expected) => {
    expect(upcomingSemester(new Date(`${today}T12:00:00`))).toBe(expected);
  });

  it('여름은 1학기와 2학기 사이, 겨울은 2학기와 다음 해 1학기 사이다', () => {
    const ids = ['2028-1', '2027-동', '2027-2', '2027-하', '2027-1'];
    expect([...ids].sort((a, b) => semesterRank(a) - semesterRank(b))).toEqual([...ids].reverse());
  });

  it.each([
    [6, 42, ['2027-1', '2027-2']],
    [1, 115, ['2027-1', '2027-2', '2028-1', '2028-2', '2029-1', '2029-2', '2030-1']],
    [8, 3, ['2027-1']],
    [10, 3, ['2027-1']],
    [8, 0, []],
    [6, 0, []],
  ])('%i학기를 마치고 %i학점이 남은 학생에게 기본 학기를 보여 준다', (completed, left, expected) => {
    expect(align(EMPTY, UPCOMING, remainingSemesters(completed, left)).semesters.map(({ id }) => id)).toEqual(expected);
  });

  it('신입생은 오늘 날짜와 상관없이 입학하는 1학기부터 8학기를 채운다', () => {
    const start = planningStart(new Date(2026, 11, 23), 2027);
    expect(start).toEqual({ upcoming: '2027-1', earliest: '2027-1' });
    expect(planningStart(new Date(2027, 3, 1), 2027)).toEqual(start);
    const ids = alignSemesters(EMPTY, { ...start, remaining: 8 }).semesters.map((semester) => semester.id);
    expect([ids.length, ids[0], ids.at(-1)]).toEqual([8, '2027-1', '2030-2']);
    expect(planningStart(new Date(2026, 11, 23))).toEqual({ upcoming: '2027-1', earliest: '2026-동' });
  });

  it('지난 학기는 담은 과목이 있을 때만 남긴다', () => {
    const first = align(EMPTY);
    const later = align({ ...plan([MAJOR.key, '2027-1', 3]), semesters: first.semesters }, '2028-1', 1);
    expect(later.semesters.map(({ id }) => id)).toEqual(['2027-1', '2028-1']);
    expect(align(first, '2029-1', 0).semesters).toEqual([]);
  });

  it.each([
    ['2027-02-28', '2027-1'],
    ['2027-03-01', '2027-하'],
    ['2027-07-01', '2027-2'],
    ['2027-09-01', '2027-동'],
    ['2028-01-01', '2028-1'],
  ])('%s에 아직 들을 수 있는 가장 이른 학기는 %s', (today, expected) => {
    expect(earliestSemester(new Date(`${today}T12:00:00`))).toBe(expected);
  });

  it('다음 정규학기보다 앞이어도 아직 오지 않은 계절학기는 남기고 추가할 수 있다', () => {
    const summer = { id: '2027-하', goal: 3, goalOrder: null, added: true };
    const source = align({ ...EMPTY, semesters: [summer] }, '2027-2', 3, '2027-하');
    expect(source.semesters.map(({ id }) => id)).toEqual(['2027-하', '2027-2', '2028-1', '2028-2']);
    expect(seasonalOptions(align(EMPTY, '2027-2').semesters, '2027-하')[0]).toBe('2027-하');
  });

  it('직접 추가한 학기는 남기고, 모자란 학기만 앞에서부터 채운다', () => {
    const later = { id: '2028-1', goal: null, goalOrder: null, added: true };
    const source = { ...EMPTY, semesters: [later] };
    expect(align(source, UPCOMING, 2).semesters.map(({ id }) => id)).toEqual(['2027-1', '2028-1']);
    expect(align(source, UPCOMING, 0).semesters).toEqual([later]);
  });

  it('이어지는 정규학기와 아직 없는 계절학기만 추가할 수 있다', () => {
    const { semesters } = align(EMPTY);
    expect(nextRegularSemester(semesters, UPCOMING)).toBe('2028-2');
    const withGap = semesters.filter(({ id }) => id !== '2027-2');
    expect(nextRegularSemester(withGap, UPCOMING)).toBe('2027-2');
    expect(seasonalOptions(semesters, UPCOMING)).toEqual(['2027-하', '2027-동', '2028-하', '2028-동']);
  });
});

describe('남은 학점', () => {
  it('영역별로 남은 학점과 졸업 학점 중 더 많이 남은 쪽을 보여 준다', () => {
    const progress = roadmapProgress(roadmap(), plan());
    expect(progress.groups.map((group) => group.left)).toEqual([8, 30, 0]);
    expect(progress.left).toBe(42);
    expect(progress.requiredLeft).toBe(2);
    expect(roadmapProgress(roadmap({ earnedCredits: 100 }), plan()).left).toBe(38);
  });

  it('담은 만큼 줄고, 필요한 것보다 더 담으면 초과로 센다', () => {
    const progress = roadmapProgress(roadmap(), plan([LEADERSHIP.key, '2027-1', 3], [MAJOR.key, '2027-1', 4]));
    expect(progress.planned).toBe(7);
    expect(progress.groups[0]).toMatchObject({ left: 6, over: 0 });
    expect(progress.groups[1]).toMatchObject({ left: 26, over: 0 });
    const over = roadmapProgress(
      roadmap(),
      plan([LIBERAL.key, '2027-1', 3], [EAS1.key, '2027-1', 3], [EAS2.key, '2027-2', 3], [LEADERSHIP.key, '2027-1', 3]),
    );
    expect(over.groups[0]).toMatchObject({ left: 0, over: 1 });
  });

  it('이미 이수했거나, 성적표에 반영된 학기거나, 두 번 담은 과목의 학점은 세지 않는다', () => {
    const results: TCourseResult[] = [
      { id: 'c0', codeStatus: 'COMPLETED', classifiedAs: null, warnings: [] },
      { id: 'c1', codeStatus: 'DUPLICATED', classifiedAs: null, warnings: [] },
      { id: 'c2', codeStatus: 'SEMESTER_COMPLETED', classifiedAs: null, warnings: [] },
    ];
    const courses = plan(
      [MAJOR.key, '2027-1', 3],
      [MAJOR.key, '2027-1', 3],
      [MAJOR.key, '2027-1', 3],
      [MAJOR.key, '2027-1', 3],
    );
    const evaluated = roadmap({ plan: courses, courseResults: results });
    expect(roadmapProgress(evaluated, courses).planned).toBe(3);
    // 확인한 뒤 학기를 옮긴 과목은 새 결과가 올 때까지 다시 센다.
    const moved = {
      ...courses,
      courses: courses.courses.map((course) => (course.id === 'c2' ? { ...course, semester: '2027-2' } : course)),
    };
    expect(roadmapProgress(evaluated, moved).planned).toBe(6);
  });

  it('다른 영역으로 확인된 과목은 졸업 학점에만 더하고 담은 요건은 채우지 않는다', () => {
    const courses = plan([LEADERSHIP.key, '2027-1', 3]);
    const progress = roadmapProgress(
      roadmap({
        plan: courses,
        courseResults: [{ id: 'c0', codeStatus: 'OTHER_TYPE', classifiedAs: '글쓰기', warnings: [] }],
      }),
      courses,
    );
    expect(progress.planned).toBe(3);
    expect(progress.groups[0]).toMatchObject({ planned: 0, left: 8 });
  });

  it('필수 과목이 들어가는 영역과 겹치는 영역은 한 번만 센다', () => {
    const english = item('area:COMMON_GENERAL:영어', { remainingCredits: 6, areaNames: ['영어'] });
    const science = item('area:COMMON_GENERAL:과학', { remainingCredits: 3, areaNames: ['과학'] });
    const msc = item('area:COMMON_GENERAL:과학|수학', { remainingCredits: 9, areaNames: ['과학', '수학'] });
    const source = roadmap({
      groups: [
        {
          courseType: 'COMMON_GENERAL',
          name: '공통교양',
          remainingCredits: 0,
          items: [EAS1, EAS2, english, science, msc],
        },
      ],
    });
    const [group] = roadmapProgress(source, plan()).groups;
    // 영어 6학점은 EAS1, EAS2로 채워지므로 따로 담을 것이 없다.
    expect(group?.items.map(({ item: { key }, left }) => [key, left])).toEqual([
      [EAS1.key, 3],
      [EAS2.key, 3],
      [science.key, 3],
      [msc.key, 6],
    ]);
    expect(group?.left).toBe(15);
  });

  it('학점을 다 채우고 필수 과목만 남은 상태를 구분한다', () => {
    const source = roadmap({
      earnedCredits: 130,
      groups: [{ courseType: 'COMMON_GENERAL', name: '공통교양', remainingCredits: 0, items: [EAS1] }],
    });
    expect(roadmapProgress(source, plan()).onlyRequiredLeft).toBe(true);
    expect(roadmapProgress(roadmap(), plan()).onlyRequiredLeft).toBe(false);
    expect(roadmapProgress(source, plan([EAS1.key, '2027-1', 3]))).toMatchObject({ left: 0, onlyRequiredLeft: false });
  });
});

describe('목표 학점', () => {
  it.each(['2027-하', '2027-동'])('%s 계절학기는 목표와 자동 배분 모두 8학점까지 허용한다', (id) => {
    const semesters = [{ id, goal: 3, goalOrder: null, added: true }];
    const source = { ...EMPTY, semesters: pinGoal(semesters, id, 8, UPCOMING) };
    expect(source.semesters[0]?.goal).toBe(8);
    expect(pinGoal(semesters, id, 9, UPCOMING)[0]?.goal).toBe(8);

    const result = autofillPlan(roadmap(), source, UPCOMING);
    expect(semesterCredits(result.plan, id)).toBe(8);
  });

  it('남은 학점을 학기에 고르게 나눈다', () => {
    expect(distributeGoals(plan(), 42, UPCOMING)).toEqual({
      goals: { '2027-1': 14, '2027-2': 14, '2028-1': 14 },
      shortage: 0,
    });
  });

  it('한 학기를 직접 바꾸면 나머지 학기에 다시 나눈다', () => {
    const source = plan();
    const pinned = { ...source, semesters: pinGoal(source.semesters, '2027-1', 18, UPCOMING) };
    expect(distributeGoals(pinned, 42, UPCOMING).goals).toEqual({ '2027-1': 18, '2027-2': 12, '2028-1': 12 });
  });

  it('모든 학기를 직접 정하면 가장 먼저 정한 학기를 자동으로 되돌린다', () => {
    let { semesters } = plan();
    for (const id of ['2027-1', '2027-2', '2028-1']) semesters = pinGoal(semesters, id, 20, UPCOMING);
    expect(semesters.map(({ goal }) => goal)).toEqual([null, 20, 20]);
  });

  it('상한 24학점까지만 나누고 모자란 학점을 알린다', () => {
    expect(distributeGoals(plan(), 80, UPCOMING)).toEqual({
      goals: { '2027-1': 24, '2027-2': 24, '2028-1': 24 },
      shortage: 8,
    });
  });

  it('담은 학점이 목표보다 많으면 목표를 올린다', () => {
    const source = plan([MAJOR.key, '2027-1', 4], [MAJOR.key, '2027-1', 4], [MAJOR.key, '2027-1', 4]);
    const pinned = { ...source, semesters: pinGoal(source.semesters, '2027-1', 6, UPCOMING) };
    expect(distributeGoals(pinned, 30, UPCOMING).goals).toEqual({ '2027-1': 12, '2027-2': 15, '2028-1': 15 });
  });
});

describe('자동으로 나누기', () => {
  it('남은 요건을 모두 담고 선이수 순서와 학기 상한을 지킨다', () => {
    const result = autofillPlan(roadmap(), plan(), UPCOMING);
    const semesterOf = (key: string) =>
      result.plan.courses.find((course) => course.requirementKey === key)?.semester ?? '';
    expect(result).toMatchObject({ added: 42, complete: true });
    expect(semesterRank(semesterOf(EAS1.key))).toBeLessThan(semesterRank(semesterOf(EAS2.key)));
    for (const { id } of result.plan.semesters) expect(semesterCredits(result.plan, id)).toBeLessThanOrEqual(18);
  });

  it('공통교양은 앞 학기에 몰고, 학문기초와 전공은 반씩, 남는 학점은 일반교양으로 채운다', () => {
    const source = roadmap({
      earnedCredits: 76,
      groups: [
        { courseType: 'COMMON_GENERAL', name: '공통교양', remainingCredits: 12, items: [item('free:COMMON_GENERAL')] },
        {
          courseType: 'ACADEMIC_FOUNDATION',
          name: '학문기초',
          remainingCredits: 12,
          items: [item('free:ACADEMIC_FOUNDATION')],
        },
        { courseType: 'FIRST_MAJOR', name: '제1전공', remainingCredits: 24, items: [MAJOR] },
        { courseType: 'LIBERAL_ARTS', name: '일반교양', remainingCredits: 0, items: [LIBERAL] },
      ],
    });
    const result = autofillPlan(source, plan(), UPCOMING);
    const creditsOf = (id: string) =>
      ['COMMON_GENERAL', 'ACADEMIC_FOUNDATION', 'FIRST_MAJOR', 'LIBERAL_ARTS'].map((type) =>
        result.plan.courses
          .filter((course) => course.semester === id && course.requirementKey === `free:${type}`)
          .reduce((total, course) => total + course.credits, 0),
      );
    expect(['2027-1', '2027-2', '2028-1'].map(creditsOf)).toEqual([
      [12, 3, 3, 0],
      [0, 9, 9, 0],
      [0, 0, 12, 6],
    ]);
    expect(result.complete).toBe(true);
  });

  it('선이수 과목은 공통교양보다 먼저 담아 마지막 학기까지 다음 과목을 들을 수 있게 한다', () => {
    const first = item('required:FIRST_MAJOR:CSC1');
    const next = item('required:FIRST_MAJOR:CSC2', { prerequisiteKeys: [first.key] });
    const source = roadmap({
      earnedCredits: 100,
      groups: [
        { courseType: 'COMMON_GENERAL', name: '공통교양', remainingCredits: 18, items: [item('free:COMMON_GENERAL')] },
        { courseType: 'FIRST_MAJOR', name: '제1전공', remainingCredits: 12, items: [first, next, MAJOR] },
      ],
    });
    const result = autofillPlan(source, align(EMPTY, UPCOMING, 2), UPCOMING);
    const semesterOf = (key: string) => result.plan.courses.find((course) => course.requirementKey === key)?.semester;
    expect([semesterOf(first.key), semesterOf(next.key)]).toEqual(['2027-1', '2027-2']);
    expect(result.complete).toBe(true);
  });

  it('이미 담은 필수 과목은 학점에서 빠져 있어도 다시 담지 않는다', () => {
    const courses = plan([EAS1.key, '2027-1', 3]);
    const evaluated = roadmap({
      plan: courses,
      courseResults: [{ id: 'c0', codeStatus: 'DUPLICATED', classifiedAs: null, warnings: [] }],
    });
    const result = autofillPlan(evaluated, courses, UPCOMING);
    expect(result.plan.courses.filter((course) => course.requirementKey === EAS1.key)).toHaveLength(1);
  });

  it('쉬는 학기에는 담지 않는다', () => {
    const source = plan();
    const resting = { ...source, semesters: pinGoal(source.semesters, '2027-2', 0, UPCOMING) };
    const result = autofillPlan(roadmap(), resting, UPCOMING);
    expect(semesterCredits(result.plan, '2027-2')).toBe(0);
    expect(result.complete).toBe(true);
  });

  it('담을 자리가 모자라면 상한까지만 담고 다 담지 못했다고 알린다', () => {
    const result = autofillPlan(roadmap({ earnedCredits: 40 }), plan(), UPCOMING);
    expect(result.complete).toBe(false);
    for (const { id } of result.plan.semesters) expect(semesterCredits(result.plan, id)).toBeLessThanOrEqual(24);
  });
});

describe('학수번호', () => {
  it('소문자, 공백, 분반을 정리한다', () => {
    expect(normalizeCourseCode(' cse 4007-01 ')).toBe('CSE4007');
  });

  it('확인 결과에 맞는 안내를 보여 준다', () => {
    const result = (codeStatus: TCourseResult['codeStatus'], classifiedAs: string | null = null): TCourseResult => ({
      id: 'a',
      codeStatus,
      classifiedAs,
      warnings: [],
    });
    expect(courseCodeHint('', null).text).toBe('입력하면 실험, 선이수 요건도 확인해 드려요.');
    expect(courseCodeHint('CSE', null).text).toContain('영문 3자와 숫자 4자');
    expect(courseCodeHint('CSE4007', null).text).toBe('학수번호를 확인하고 있어요.');
    expect(courseCodeHint('CSE4007', result('CONFIRMED')).tone).toBe('ok');
    expect(courseCodeHint('CSE4007', result('UNREGISTERED')).text).toContain('요건은 직접 확인해 주세요');
    expect(courseCodeHint('CSE4007', result('OTHER_TYPE', '학문기초')).text).toContain('학문기초 과목이에요');
  });
});

it('요건 키로 표시 이름을 만든다', () => {
  expect(requirementLabel('area:ACADEMIC_FOUNDATION:과학|수학')).toBe('과학, 수학 영역');
  expect(requirementLabel(MAJOR.key)).toBe('전공 선택');
  expect(requirementLabel(LIBERAL.key)).toBe('일반교양 과목');
});

describe('동글인들의 선택', () => {
  const course = (courseCode: string, requirementKey: string, credits = 3) => ({
    courseCode,
    name: `과목 ${courseCode}`,
    credits,
    requirementKey,
  });
  const OS = course('CSC4001', MAJOR.key);
  const EAS = course('RGC1080', EAS1.key, 2);
  const recommendations: TRoadmapRecommendations = {
    departmentName: '컴퓨터공학전공',
    nextSemesterNumber: 6,
    semesters: [
      { number: 6, courses: [OS, EAS] },
      { number: 7, courses: [] },
    ],
  };
  const base = align(EMPTY);

  it('쉬는 학기와 계절학기를 건너뛰고 몇 번째 학기인지 셈', () => {
    const summer = { id: '2027-하', goal: 3, goalOrder: null, added: true };
    const withSummer = { ...base, semesters: [...base.semesters, summer] };
    const goals = { '2027-1': 18, '2027-하': 3, '2027-2': 0, '2028-1': 18 };
    const numberOf = (id: string) => semesterNumber(withSummer, goals, id, UPCOMING, 6);
    expect(['2027-1', '2027-하', '2027-2', '2028-1'].map(numberOf)).toEqual([6, null, null, 7]);
  });

  it('데이터가 모자란 학기는 null, 모두 들은 학기는 빈 목록', () => {
    expect(recommendedCourses(recommendations, base, 6)).toEqual([OS, EAS]);
    expect(recommendedCourses(recommendations, base, 7)).toEqual([]);
    expect(recommendedCourses(recommendations, base, 8)).toBeNull();
  });

  const place = (source: TRoadmapPlan, semester: string, target: typeof OS, goal = 18) =>
    placeRecommendedCourse(source, semester, target, { goal, isOpen: () => true, item: EAS1 });
  const planned = (id: string, semester: string, requirementKey: string, credits = 3, name = '') => ({
    id,
    requirementKey,
    semester,
    name,
    courseCode: '',
    alternative: '',
    credits,
    english: false,
  });

  it('담은 과목은 다른 학기에 담았어도 추천에서 빠짐', () => {
    const added = place(place(base, '2027-2', OS).plan, '2028-1', EAS).plan;
    expect(recommendedCourses(recommendations, added, 6)).toEqual([]);
    expect(added.courses).toMatchObject([
      { semester: '2027-2', name: OS.name, courseCode: 'CSC4001', credits: 3 },
      { semester: '2028-1', requirementKey: EAS1.key, name: EAS1.name, courseCode: '', credits: 2 },
    ]);
  });

  it('같은 학기에 과목을 정하지 않은 같은 요건이 있으면 그 자리를 채움', () => {
    const source = { ...base, courses: [planned('a', '2027-2', MAJOR.key), planned('b', '2027-1', MAJOR.key)] };
    const { plan: added, moved } = place(source, '2027-1', OS, 3);
    expect(moved).toBeUndefined();
    expect(added.courses).toMatchObject([
      { id: 'a', semester: '2027-2', name: '' },
      { id: 'b', semester: '2027-1', name: OS.name, courseCode: 'CSC4001' },
    ]);
  });

  it('자리가 다른 학기에 있으면 가져오고, 목표를 넘으면 정하지 않은 과목과 자리를 바꿈', () => {
    const source = {
      ...base,
      courses: [
        planned('decided', '2027-1', LIBERAL.key, 3, '사진의이해'),
        planned('undecided', '2027-1', LIBERAL.key),
        planned('slot', '2027-2', MAJOR.key),
      ],
    };
    const full = place(source, '2027-1', OS, 6);
    expect(full.moved).toMatchObject({ id: 'undecided', semester: '2027-2' });
    expect(full.plan.courses.map(({ id, semester }) => [id, semester])).toEqual([
      ['decided', '2027-1'],
      ['undecided', '2027-2'],
      ['slot', '2027-1'],
    ]);
    expect(semesterCredits(full.plan, '2027-1')).toBe(6);

    const roomy = place(source, '2027-1', OS, 9);
    expect(roomy.moved).toBeUndefined();
    expect(roomy.plan.courses).toHaveLength(3);
  });

  it('지난 학기의 자리는 가져오지 않음', () => {
    const source = { ...base, courses: [planned('old', '2026-2', MAJOR.key)] };
    const options = { goal: 18, isOpen: (id: string) => id !== '2026-2' };
    expect(placeRecommendedCourse(source, '2027-1', OS, options).plan.courses).toHaveLength(2);
  });
});
