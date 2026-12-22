/** [관리자] 관리자 화면 접근 범위: 전체 관리자·승인된 교직원·그 외 */
import { describe, expect, it } from 'vitest';

import { ADMIN_HOME_PATH, canOpenAdminPath, getAdminAccess } from '@/utils/auth/adminAccess';

const staff = (staffApproved: boolean) => ({ memberType: 'STAFF' as const, staffApproved });

describe('관리자 화면 접근 범위', () => {
  it('전체 관리자(SUPER_ADMIN·과도기 ADMIN)는 내 정보와 무관하게 full', () => {
    expect(getAdminAccess('SUPER_ADMIN', undefined)).toBe('full');
    expect(getAdminAccess('ADMIN', undefined)).toBe('full');
  });

  it('교직원 토큰은 승인된 경우만 staff, 승인 전·정보 없음은 접근 불가', () => {
    expect(getAdminAccess('STAFF', staff(true))).toBe('staff');
    expect(getAdminAccess('STAFF', staff(false))).toBeNull();
    expect(getAdminAccess('STAFF', undefined)).toBeNull();
  });

  it('학생·외부인·비로그인은 승인 표시가 있어도 접근 불가', () => {
    expect(getAdminAccess('STUDENT', staff(true))).toBeNull();
    expect(getAdminAccess('EXTERNAL', staff(true))).toBeNull();
    expect(getAdminAccess(null, staff(true))).toBeNull();
  });

  it('승인된 교직원은 과목·졸업 요건·FAQ·PDF 테스트만 열고 신고·동아리 관리는 막힘', () => {
    [
      '/admin',
      '/admin/course-classifications',
      '/admin/graduation-requirements',
      '/admin/faqs',
      '/admin/report-preview',
    ].forEach((path) => expect(canOpenAdminPath('staff', path)).toBe(true));
    ['/admin/reports', '/admin/clubs', '/admin/clubs/register', '/admin/clubs/edit', '/admin/faqs-old'].forEach(
      (path) => expect(canOpenAdminPath('staff', path)).toBe(false),
    );
  });

  it('관리자 첫 화면은 PDF 리포트 테스트이고 승인된 교직원도 열 수 있음', () => {
    expect(ADMIN_HOME_PATH).toBe('/admin/report-preview');
    expect(canOpenAdminPath('staff', ADMIN_HOME_PATH)).toBe(true);
  });

  it('전체 관리자는 모든 화면, 접근 불가는 어떤 화면도 못 엶', () => {
    expect(canOpenAdminPath('full', '/admin/reports')).toBe(true);
    expect(canOpenAdminPath(null, '/admin/faqs')).toBe(false);
  });
});
