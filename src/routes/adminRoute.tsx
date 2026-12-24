import { Outlet, useLocation } from 'react-router-dom';

import Loading from '@/components/common/feedback/loading';
import useAdminAccess from '@/hooks/auth/useAdminAccess';
import Redirect from '@/routes/redirect';
import { ADMIN_HOME_PATH, canOpenAdminPath } from '@/utils/auth/adminAccess';

// 관리자 라우트 게이트. 인증/온보딩은 ProtectedRoute가 먼저 처리하고, 여기서는 관리자 화면 접근 범위만 확인한다.
// 전체 관리자는 모든 화면을, 승인된 교직원은 STAFF_ADMIN_PATHS만 연다. 교직원이 막힌 화면 주소로 들어오면 관리자 첫 화면으로 보낸다.
export default function AdminRoute() {
  const { pathname } = useLocation();
  const { access, isChecking } = useAdminAccess();

  if (isChecking) return <Loading />;
  if (access === null) return <Redirect to="/" />;
  if (!canOpenAdminPath(access, pathname)) return <Redirect to={ADMIN_HOME_PATH} />;

  return <Outlet />;
}
