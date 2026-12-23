import type { TCommonResponse } from '@/types/common';
import type { TStudentTrack } from '@/types/department';

// GET /api/users/me/reports 응답
// 성적표(학업 리포트) 메타 정보 + 학기별 수강 이력(학기 오름차순 그룹)

// 상단 메타 정보
export type TReportMeta = {
  admissionYear: number; // 입학년도(교육과정 적용년도)
  collegeName: string | null; // 소속 단과대학명 (학과 연결 실패 시 PDF 원문, 원문도 없으면 null)
  department: string | null; // 전공 학과명 (학과 연결 실패 시 PDF 원문, 원문도 없으면 null)
  reportDepartmentId: number | null; // 졸업 요건 기준으로 직접 고른 학과 (바꾸지 않았으면 아래 이름과 함께 null)
  reportCollegeName: string | null;
  reportDepartment: string | null;
  reportTrack: TStudentTrack | null; // 함께 고른 과정 (과정을 나누지 않는 학과면 null)
  subMajor1: string | null; // 제1부전공 학과명 (없으면 null)
  subMajor2: string | null; // 제2부전공 학과명 (없으면 null)
  dualMajor1: string | null; // 제1복수전공 학과명 (없으면 null)
  dualMajor2: string | null; // 제2복수전공 학과명 (없으면 null)
  academicStatus: string; // 학적 상태 (예: 재학)
  totalCredits: number; // 총취득학점
  gpa: number; // 평점 평균
  majorGpa: number | null; // 원래 학과의 전공 평점 평균 (기준 학과를 바꿔도 유지, 계산 가능한 학점이 없으면 null)
  dualMajor1Gpa: number | null; // 복수1 평점 평균 (기준 학과를 바꿔도 유지, 미등록이거나 계산 가능한 학점이 없으면 null)
  completedSemesters: number; // 이수 학기 수
  createdAt: string; // 성적표 최초 생성 시각 (ISO)
  updatedAt: string; // 최종 수정 시각 (ISO)
};

// 개별 수강 이력
export type TTranscriptRecord = {
  id: number;
  courseCode: string; // 학수번호
  courseName: string; // 교과목명
  credits: number; // 학점
  courseType: string; // 이수 구분 (PDF 원시 문자열: 전공/공교/일교 등)
  originalCourseType: string | null; // 기준 학과를 바꾸기 전의 이수 구분 (달라진 적 없으면 null)
  areaName: string | null; // 이수 영역명 (없으면 null)
  grade: string; // 성적 (A+, A0, ... P, NP)
  retake: boolean; // 재수강 여부
};

// 학기별 수강 이력 그룹
export type TSemesterCourses = {
  semester: string; // 학기 (예: 2023-1, 2023-여름)
  records: TTranscriptRecord[];
};

export type TGetUserReportsResult = {
  meta: TReportMeta;
  courses: TSemesterCourses[];
};

export type TGetUserReportsResponse = TCommonResponse<TGetUserReportsResult>;
