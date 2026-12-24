import type { TCommonResponse } from '@/types/common';
import type { TDepartmentOption, TStudentTrack } from '@/types/department';

// GET·PUT /api/roadmap. 계획은 통째로 저장하고, 판정 결과는 서버가 저장 성적표에 계획을 더해 계산한다.

// 학기. 계절학기는 2027-하(여름), 2027-동(겨울)이다.
export type TRoadmapSemester = {
  id: string;
  goal: number | null; // 직접 정한 목표 학점. 자동으로 나누면 null
  goalOrder: number | null; // 목표를 직접 정한 순서
  added: boolean; // 기본 학기가 아니라 직접 추가한 학기인지
};

export type TRoadmapCourse = {
  id: string;
  requirementKey: string; // required:FIRST_MAJOR:CSE4066 / area:COMMON_GENERAL:리더십 / free:FIRST_MAJOR
  semester: string;
  name: string;
  courseCode: string;
  alternative: string;
  credits: number;
  english: boolean;
};

export type TRoadmapPlan = {
  semesters: TRoadmapSemester[];
  courses: TRoadmapCourse[];
  checkedKeys: string[];
};

export type TRequirementKind = 'REQUIRED' | 'AREA' | 'FREE';

export type TRequirementItem = {
  key: string;
  kind: TRequirementKind;
  name: string;
  remainingCredits: number; // 영역 요건의 남은 학점. 그 밖에는 0
  areaNames: string[];
  prerequisiteKeys: string[]; // 먼저 들어야 하는 남은 필수 과목
};

export type TRequirementGroup = {
  courseType: string;
  name: string;
  remainingCredits: number; // 성적표 기준. 계획은 반영하지 않는다.
  items: TRequirementItem[];
};

export type TRequirementCheck = { key: string; name: string; satisfied: boolean };

export type TCourseCodeStatus =
  | 'NONE'
  | 'CONFIRMED'
  | 'UNREGISTERED'
  | 'OTHER_TYPE'
  | 'REQUIRED_COURSE'
  | 'COMPLETED'
  | 'SEMESTER_COMPLETED'
  | 'DUPLICATED';

export type TCourseResult = {
  id: string;
  codeStatus: TCourseCodeStatus;
  classifiedAs: string | null;
  warnings: string[];
};

// 성적표 없이 학과와 과정을 직접 골라 쓰는 신입생
export type TFreshman = {
  admissionYear: number;
  departmentId: number;
  collegeName: string;
  departmentName: string;
  track: TStudentTrack | null; // 과정을 나누지 않는 학과면 null
};

export type TRoadmap = {
  plan: TRoadmapPlan;
  earnedCredits: number;
  targetCredits: number;
  completedSemesters: number; // 성적표의 등록 정규학기 수. 계절학기는 빼고 센다
  groups: TRequirementGroup[];
  checks: TRequirementCheck[];
  courseResults: TCourseResult[];
  accuracyWarning: boolean;
  freshman: TFreshman | null; // 성적표가 있는 학생은 null
};

export type TRoadmapResponse = TCommonResponse<TRoadmap>;

// GET /api/roadmap/departments. 해당 학번의 졸업 요건이 아직 없으면 빈 목록이다.
export type TRoadmapDepartments = { admissionYear: number; departments: TDepartmentOption[] };
export type TRoadmapDepartmentsResponse = TCommonResponse<TRoadmapDepartments>;

// GET /api/roadmap/recommendations. 인원수는 받지 않고, 과목은 많이 들은 순서다.
export type TRecommendedCourse = {
  courseCode: string;
  name: string;
  credits: number;
  requirementKey: string; // 이 과목을 담을 졸업 요건
};

export type TRoadmapRecommendations = {
  departmentName: string | null;
  nextSemesterNumber: number; // 다음에 등록할 정규학기가 몇 번째인지
  semesters: { number: number; courses: TRecommendedCourse[] }[]; // 데이터가 모자란 학기는 없다
};

export type TRoadmapRecommendationsResponse = TCommonResponse<TRoadmapRecommendations>;
