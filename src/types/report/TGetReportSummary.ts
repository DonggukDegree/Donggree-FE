import type { TCommonResponse } from '@/types/common';
import type { TCourseType } from '@/types/course';

// GET /api/reports/summary 응답 — 전체 졸업 달성률 요약 + courseType별 이수 현황

// 상단 요약
export type TReportSummary = {
  achievementRate: number; // 전체 졸업 달성률 (0~100)
  earnedCredits: number; // 현재 이수 학점
  targetCredits: number; // 목표 이수 학점
  remainingCredits: number; // 잔여 학점
  gpa: number; // 총 평점 평균
  graduated: boolean; // 졸업 판정 여부
  unsatisfiedReasons: string[]; // 졸업요건 부문 미충족 사유 목록
};

// 영역(courseType)별 개요 카드
export type TAreaOverview = {
  courseType: TCourseType; // COMMON_GENERAL, LIBERAL_ARTS, ...
  courseTypeName: string; // 공통교양, 일반교양, ...
  achievementRate: number; // 해당 영역 달성률 (0~100)
  remainingCredits: number; // 해당 영역 잔여 학점
  satisfied: boolean; // 해당 영역 요건 충족 여부
};

export type TGetReportSummaryResult = {
  summary: TReportSummary;
  areaOverviews: TAreaOverview[];
  // 복수전공 판정 누락·복수전공 2·부전공·편입으로 정확도 경고가 필요한지 여부
  hasUnsupportedMajor: boolean;
  // 영어패스제 결과
  englishPassed: boolean | null;
  additionalNotices: {
    requirementSetId: number;
    collegeName: string | null;
    departmentName: string | null;
    track: 'ALL' | 'GENERAL' | 'ADVANCED' | null;
    yearStart: number;
    yearEnd: number;
    content: string;
  }[];
};

export type TGetReportSummaryResponse = TCommonResponse<TGetReportSummaryResult>;

// 판정 불가(404 GRADUATION404_2) 응답의 result. 이전 서버는 null을 보낸다.
// DEPARTMENT_UNRESOLVED: 성적표의 학과를 학과 목록과 연결하지 못함 / REQUIREMENT_SET_MISSING: 적용 가능한 졸업 요건 없음
export type TReportUnavailableResult = {
  reason: 'DEPARTMENT_UNRESOLVED' | 'REQUIREMENT_SET_MISSING';
};
