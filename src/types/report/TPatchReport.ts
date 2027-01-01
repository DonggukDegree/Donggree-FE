import type { TCommonResponse } from '@/types/common';
import type { TSemesterCourses } from '@/types/report/TGetUserReports';

// PATCH /api/users/me/reports 요청 — 최종 수강 이력과 명시적으로 삭제한 기존 기록 번호
export type TPatchReportCourse = {
  recordId?: number; // 기존 과목만 전송
  semester: string; // 학기 (예: 2023-1)
  courseType: string; // 이수 구분
  areaName?: string; // 이수 영역 (선택)
  courseCode: string; // 학수번호
  courseName: string; // 교과목명
  credits: number; // 학점
  grade: string; // 성적 (A+, A0, ... P, NP)
  retake: boolean; // 재수강 여부
};

export type TPatchReportRequest = {
  courses: TPatchReportCourse[];
  deletedRecordIds: number[]; // 삭제가 없어도 빈 배열을 전송
};

// 응답 result: 재계산된 학점·평점 + 학기 오름차순으로 그룹핑한 전체 수강 이력
export type TPatchReportResult = {
  totalCredits: number;
  gpa: number;
  courses: TSemesterCourses[];
};

export type TPatchReportResponse = TCommonResponse<TPatchReportResult>;
