/**
 * [관리자] 현재 회원의 관리자 화면 접근 범위
 * 역할 토큰이 교직원(STAFF)일 때만 내 정보를 조회해 승인 여부를 확인한다(이미 받은 캐시를 쓰며, 다른 역할은 조회하지 않는다).
 * 관리자 라우트 게이트, 헤더 메뉴, 마이페이지의 관리자 화면 버튼이 함께 쓴다.
 */
import useCurrentRole from '@/hooks/auth/useCurrentRole';
import useUserInfo from '@/hooks/user/useUserInfo';
import { getAdminAccess } from '@/utils/auth/adminAccess';

export default function useAdminAccess() {
  const role = useCurrentRole();
  const isStaffToken = role === 'STAFF';
  const { data: user, isPending } = useUserInfo(isStaffToken);
  const access = getAdminAccess(role, isStaffToken ? user : undefined);
  return {
    access,
    // 내 정보를 받은 뒤에도 접근 범위가 없는 교직원은 승인 대기 중이다. 화면은 열어 주지 않고 안내에만 쓴다.
    isStaffPending: isStaffToken && user !== undefined && access === null,
    // 교직원 토큰이면 승인 여부를 받기 전까지 판단을 미룬다.
    isChecking: isStaffToken && isPending,
  };
}
