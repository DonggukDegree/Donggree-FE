/** [관리자] 접근 범위 훅의 교직원 승인 대기 판별 검사 */
import { beforeEach, expect, it, vi } from 'vitest';

import useAdminAccess from '@/hooks/auth/useAdminAccess';

const state = vi.hoisted(() => ({
  role: 'STAFF' as string | null,
  user: undefined as { memberType: string; staffApproved: boolean } | undefined,
}));

vi.mock('@/hooks/auth/useCurrentRole', () => ({ default: () => state.role }));
vi.mock('@/hooks/user/useUserInfo', () => ({
  default: () => ({ data: state.user, isPending: state.user === undefined }),
}));

beforeEach(() => {
  state.role = 'STAFF';
  state.user = undefined;
});

it('승인 전 교직원은 승인 대기이고 관리자 화면은 열리지 않음', () => {
  state.user = { memberType: 'STAFF', staffApproved: false };
  expect(useAdminAccess()).toEqual({ access: null, isStaffPending: true, isChecking: false });
});

it('승인된 교직원은 승인 대기가 아님', () => {
  state.user = { memberType: 'STAFF', staffApproved: true };
  expect(useAdminAccess()).toEqual({ access: 'staff', isStaffPending: false, isChecking: false });
});

it('내 정보를 받기 전에는 승인 대기로 단정하지 않음', () => {
  expect(useAdminAccess()).toEqual({ access: null, isStaffPending: false, isChecking: true });
});

it.each(['STUDENT', 'EXTERNAL', 'SUPER_ADMIN', null])('교직원이 아닌 회원(%s)은 승인 대기가 아님', (role) => {
  state.role = role;
  state.user = { memberType: 'STUDENT', staffApproved: false };
  expect(useAdminAccess().isStaffPending).toBe(false);
});
