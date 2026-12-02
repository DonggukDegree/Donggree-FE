/**
 * [졸업 판정] 리포트 판정 불가(GRADUATION404_2) 세부 사유 해석
 * 성적표는 저장됐지만 판정할 수 없는 이유를 학과 미식별·요건 없음으로 나눈다.
 * 세부 사유가 없는 이전 서버 응답은 기존 미지원 안내로 처리한다.
 */
import { isAxiosError } from 'axios';

import type { TAnalyticsErrorParams, TReportBlockReason } from '@/constants/analytics';
import {
  REPORT_UNAVAILABLE_MODAL,
  type TReportModalContent,
  UNSUPPORTED_CURRICULUM_MODAL,
} from '@/constants/report/reportModals';
import type { TCommonResponse } from '@/types/common';
import type { TReportUnavailableResult } from '@/types/report/TGetReportSummary';
import { analyticsError } from '@/utils/analytics/analyticsError';

const BLOCK_REASONS: Record<TReportUnavailableResult['reason'], TReportBlockReason> = {
  DEPARTMENT_UNRESOLVED: 'department_unresolved',
  REQUIREMENT_SET_MISSING: 'requirement_missing',
};

export const getReportBlockReason = (error: unknown): TReportBlockReason | null => {
  if (!isAxiosError<TCommonResponse<Partial<TReportUnavailableResult> | null>>(error)) return null;
  const reason = error.response?.data?.result?.reason;
  return reason && Object.hasOwn(BLOCK_REASONS, reason) ? BLOCK_REASONS[reason] : null;
};

export const getReportUnavailableModal = (reason: TReportBlockReason | null): TReportModalContent =>
  reason ? REPORT_UNAVAILABLE_MODAL[reason] : UNSUPPORTED_CURRICULUM_MODAL;

/** 판정 불가 안내 문구와 error_shown 파라미터. 사유가 없는 이전 응답은 report_block_reason을 붙이지 않는다. */
export const buildReportUnavailableNotice = (error: unknown) => {
  const reason = getReportBlockReason(error);
  const analytics: TAnalyticsErrorParams = analyticsError('graduation', error);
  if (reason) analytics.report_block_reason = reason;
  return { modal: getReportUnavailableModal(reason), analyticsError: analytics };
};
