/** [졸업 판정] 판정 불가 사유(학과 미식별·요건 없음)별 안내와 이전 응답 호환 검증 */
import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';

import { REPORT_UNAVAILABLE_MODAL, UNSUPPORTED_CURRICULUM_MODAL } from '@/constants/report/reportModals';
import { buildReportUnavailableNotice, getReportBlockReason } from '@/utils/report/reportUnavailable';

const notFound = (result: unknown) => {
  const headers = new AxiosHeaders();
  return new AxiosError('failed', '404', { headers }, null, {
    status: 404,
    statusText: '',
    headers,
    config: { headers },
    data: { isSuccess: false, code: 'GRADUATION404_2', message: '적용 가능한 졸업 요건을 찾을 수 없습니다.', result },
  });
};

describe('리포트 판정 불가 안내', () => {
  it('학과 미식별은 저장 사실과 학과명 확인 경로를 안내하고 사유를 기록', () => {
    const notice = buildReportUnavailableNotice(notFound({ reason: 'DEPARTMENT_UNRESOLVED' }));
    expect(notice.modal).toBe(REPORT_UNAVAILABLE_MODAL.department_unresolved);
    expect(notice.modal.subtitle).toContain('성적표는 저장됐지만');
    expect(notice.modal.description).toContain('고객지원');
    expect(notice.analyticsError).toEqual({
      error_source: 'graduation',
      code: 'GRADUATION404_2',
      status: 404,
      report_block_reason: 'department_unresolved',
    });
  });

  it('요건 없음은 저장 사실과 지원 준비 상태를 안내하고 사유를 기록', () => {
    const notice = buildReportUnavailableNotice(notFound({ reason: 'REQUIREMENT_SET_MISSING' }));
    expect(notice.modal).toBe(REPORT_UNAVAILABLE_MODAL.requirement_missing);
    expect(notice.modal.subtitle).toContain('성적표는 저장됐지만');
    expect(notice.modal.description).toContain('다시 업로드하지 않아도');
    expect(notice.analyticsError.report_block_reason).toBe('requirement_missing');
  });

  it('사유 없는 이전 서버 응답과 알 수 없는 사유는 기존 미지원 안내로 처리하고 사유를 붙이지 않음', () => {
    for (const result of [null, {}, { reason: 'UNKNOWN' }]) {
      const notice = buildReportUnavailableNotice(notFound(result));
      expect(notice.modal).toBe(UNSUPPORTED_CURRICULUM_MODAL);
      expect(notice.analyticsError).not.toHaveProperty('report_block_reason');
    }
    expect(getReportBlockReason(new Error('x'))).toBeNull();
  });
});
