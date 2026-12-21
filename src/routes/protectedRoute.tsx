import { Outlet, useLocation } from 'react-router-dom';

import Loading from '@/components/common/feedback/loading';
import useUserInfo from '@/hooks/user/useUserInfo';
import ServerError from '@/pages/exception/serverError';
import Redirect from '@/routes/redirect';
import { getErrorStatus } from '@/utils/error';

// 2단 라우팅 게이트.
// 1) 인증 게이트: 사용자 정보 조회 실패 시 분기.
//    - 응답 없음(서버 다운)·5xx → 에러 화면(미인증과 구분)
//    - 4xx(미인증 등) → 로그인 화면 (401이면 axios 인터셉터가 refresh를 먼저 시도)
// 2) 온보딩 게이트: 온보딩 미완료(onboarded === false)면 무조건 온보딩 화면으로 강제하고,
//    (교직원·외부인은 온보딩을 마쳐도 학번이 없으므로 학번 유무로 판단하지 않는다)
//    완료한 사용자가 온보딩 화면에 진입하면 홈으로 돌려보낸다.
export default function ProtectedRoute() {
  const { data, isPending, isError, error, refetch, isFetching } = useUserInfo();
  const { pathname } = useLocation();

  // 인증 확인이 끝날 때까지 기존 공용 로딩 컴포넌트를 보여준다.
  // (이 컴포넌트는 Layout의 Outlet 자리에 렌더되므로 Header/Footer 사이를 flex-1로 채운다)
  // 에러 화면에서 "다시 시도"로 재요청이 진행 중일 때도 로딩을 보여준다.
  if (isPending || (isError && isFetching)) {
    return <Loading />;
  }

  if (isError || !data) {
    // 서버 다운(응답 없음)·서버 오류(5xx)는 로그인이 아니라 에러 화면으로 안내한다.
    const status = getErrorStatus(error);
    if (!status || status >= 500) {
      return <ServerError error={error} source="authentication" onRetry={() => refetch()} />;
    }
    // 그 외(4xx, 미인증 등)는 로그인 화면으로.
    return <Redirect to="/login" />;
  }

  const needsOnboarding = !data.onboarded;
  const onOnboardingPage = pathname === '/onboarding';

  // 온보딩 미완료자는 온보딩 화면에서만 머무를 수 있다. (스킵 불가)
  if (needsOnboarding && !onOnboardingPage) {
    return <Redirect to="/onboarding" />;
  }
  // 이미 온보딩을 마친 사용자는 온보딩 화면에 들어올 수 없다.
  if (!needsOnboarding && onOnboardingPage) {
    return <Redirect to="/" />;
  }

  return <Outlet />;
}
