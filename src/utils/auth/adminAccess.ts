/**
 * [관리자] 관리자 화면 접근 범위
 * 전체 관리자(SUPER_ADMIN, 과도기 ADMIN 토큰)는 모든 관리자 화면을 쓴다.
 * 관리자가 승인한 교직원은 과목 관리·졸업 요건 관리(목록 조회만), FAQ 관리(작성·수정, 삭제 불가), PDF 리포트 테스트만 쓴다.
 * 신고 관리·동아리 관리는 열지 않는다. 서버(BE SecurityConfig·@adminAccess)도 같은 범위로 막는다.
 */
import type { TUserInfo } from '@/types/user/TGetUserInfo';
import type { TUserRole } from '@/utils/auth/authRole';
import { isAdminRole } from '@/utils/auth/authRole';
import { isApprovedStaff } from '@/utils/user/memberType';

// full: 전체 관리자, staff: 승인된 교직원, null: 관리자 화면 접근 불가
export type TAdminAccess = 'full' | 'staff' | null;

// 관리자 첫 화면. 교직원도 쓸 수 있는 화면이어야 한다(/admin 이동과 교직원이 막힌 주소에서 돌아갈 곳).
export const ADMIN_HOME_PATH = '/admin/report-preview';

// 승인된 교직원이 열 수 있는 관리자 화면
export const STAFF_ADMIN_PATHS = [
  '/admin/course-classifications',
  '/admin/graduation-requirements',
  '/admin/faqs',
  '/admin/report-preview',
] as const;

// 역할 토큰과 내 정보로 접근 범위를 정한다. 교직원 승인은 토큰이 아니라 내 정보(staffApproved)로 본다.
export const getAdminAccess = (
  role: TUserRole | null,
  user: Pick<TUserInfo, 'memberType' | 'staffApproved'> | null | undefined,
): TAdminAccess => {
  if (isAdminRole(role)) return 'full';
  if (role === 'STAFF' && isApprovedStaff(user)) return 'staff';
  return null;
};

// 이 접근 범위로 해당 관리자 주소를 열 수 있는지. /admin은 누구나 첫 화면(ADMIN_HOME_PATH)으로 보낸다.
export const canOpenAdminPath = (access: TAdminAccess, pathname: string) => {
  if (access === 'full') return true;
  if (access !== 'staff') return false;
  if (pathname === '/admin' || pathname === '/admin/') return true;
  return STAFF_ADMIN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
};
