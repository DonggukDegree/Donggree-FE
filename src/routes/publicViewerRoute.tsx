/**
 * [라우팅] 공개 화면 게이트 (동글맵, 동아리 쇼핑 목록)
 * 동글맵(/map, /map/places/{id})과 동아리 쇼핑 목록(/clubs)은 비로그인에게도 열어 두되,
 * 로그인 회원에게는 ProtectedRoute와 같은 온보딩 강제를 유지한다.
 *  - 로그인 이력 없음·미인증(4xx) → 비회원으로 화면 표시(로그인 화면으로 보내지 않음)
 *  - 응답 없음·5xx → 회원을 비회원으로 오인하지 않도록 서버 오류 화면
 *  - 온보딩 미완료 회원 → 온보딩 화면 (온보딩 직후 캐시 갱신 중이면 갱신을 기다린다)
 * 온보딩 판단 기준(onboarded)은 ProtectedRoute와 같게 유지한다. 교직원·외부인은 온보딩을 마쳐도 학번이 없다.
 */
import { Outlet } from 'react-router-dom';

import Loading from '@/components/common/feedback/loading';
import usePublicViewer from '@/hooks/auth/usePublicViewer';
import ServerError from '@/pages/exception/serverError';
import Redirect from '@/routes/redirect';

export default function PublicViewerRoute() {
  const { user, isGuest, isChecking, isError, isFetching, error, refetch } = usePublicViewer();

  if (isChecking || (isError && isFetching)) return <Loading />;
  if (isGuest) return <Outlet />;
  if (!user) return <ServerError error={error} source="authentication" onRetry={() => refetch()} />;

  if (!user.onboarded) return isFetching ? <Loading /> : <Redirect to="/onboarding" />;
  return <Outlet />;
}
