/** [로그인 > 콜백] URL 정리 후 인증·사용자 확인 결과만 기록 */
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

import { requestAccessToken } from '@/apis/auth/refreshAccessToken';
import { getUserInfo } from '@/apis/user/user';
import Loading from '@/components/common/feedback/loading';
import { FEATURES } from '@/constants/features';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useAuthStore } from '@/stores/authStore';
import {
  getAnalyticsIdentityGeneration,
  markCallbackSanitized,
  syncAnalyticsIdentity,
  trackEvent,
  trackPageView,
} from '@/utils/analytics/analytics';
import { analyticsError } from '@/utils/analytics/analyticsError';
import { getRoleFromAccessToken, isAdminRole } from '@/utils/auth/authRole';
import { consumeLoginAttempt } from '@/utils/auth/loginAttempt';
import { clearLoginOrigin, readLoginOrigin, readLoginReturnPath } from '@/utils/auth/loginOrigin';
import { methodFor, rememberLogin } from '@/utils/auth/social';
import {
  formatSuspensionMessage,
  getSuspensionFromError,
  parseSuspensionParams,
  SUSPENSION_TOAST_ID,
} from '@/utils/auth/suspension';
import { resetSurveyPromptForLogin } from '@/utils/surveyPrompt';

const SocialCallback = lazy(() => import('@/components/auth/socialCallback'));
// URL 정리 후에도 같은 절차를 유지해 일반 로그인으로 잘못 분기하지 않는다.
// 성공 콜백에서 HttpOnly 쿠키로 액세스 토큰을 받는다.
export default function AuthCallback() {
  const [params] = useSearchParams();
  const [social] = useState(
    () => FEATURES.SOCIAL_LOGIN && (params.has('social') || params.get('error') === 'social_failed'),
  );
  return social ? (
    <Suspense fallback={<Loading />}>
      <SocialCallback />
    </Suspense>
  ) : (
    <LoginCallback />
  );
}

function LoginCallback() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  // StrictMode에서 useEffect가 두 번 실행되는 것을 막아 토큰 처리/이동이 중복되지 않게 한다.
  const handledRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const previousRole = getRoleFromAccessToken(useAuthStore.getState().accessToken);
    const attemptId = consumeLoginAttempt();
    const method = methodFor(searchParams.get('method'));
    const completed = searchParams.get('login') === 'success';

    // 기존 서버의 콜백도 배포 전환 기간에 처리한다. 분석이나 네트워크 요청 전에 주소를 정리한다.
    let accessToken = completed ? null : searchParams.get('accessToken');
    let suspension = parseSuspensionParams(searchParams);
    let failed = Boolean(searchParams.get('error'));
    window.history.replaceState(window.history.state, '', '/login/callback');
    setSearchParams({}, { replace: true });

    const completeLogin = async () => {
      if (completed && !accessToken && !failed && !suspension) {
        const generation = getAnalyticsIdentityGeneration();
        try {
          accessToken = await requestAccessToken();
        } catch (error) {
          suspension = isAxiosError(error) ? getSuspensionFromError(error.response?.data) : null;
          failed = !suspension;
        }
        if (
          !mountedRef.current ||
          (generation !== getAnalyticsIdentityGeneration() && useAuthStore.getState().accessToken !== accessToken)
        )
          return;
      }

      if (accessToken && !failed && !suspension) setAccessToken(accessToken);
      markCallbackSanitized();
      trackPageView('/login/callback', window.history.state?.key ?? 'default');

      // 정지 회원은 토큰을 받지 못한다. 정지 기간을 공용 토스트로 알리고 홈으로 보낸다.
      if (!searchParams.has('resumed') && (completed || failed || suspension || accessToken))
        trackEvent('login_return', { method, attempt_id: attemptId });
      if (suspension) {
        clearAuth();
        syncAnalyticsIdentity(isAdminRole(previousRole) ? 'excluded' : 'allowed', null);
        trackEvent('login_failure', { method, attempt_id: attemptId, code: 'MEMBER_SUSPENDED', status: 403 });
        toast(formatSuspensionMessage(suspension), { id: SUSPENSION_TOAST_ID, duration: 10_000 });
        navigate('/', { replace: true });
        return;
      }

      if (failed || !accessToken) {
        clearAuth();
        syncAnalyticsIdentity(
          isAdminRole(getRoleFromAccessToken(accessToken) ?? previousRole) ? 'excluded' : 'allowed',
          null,
        );

        trackEvent('login_failure', {
          method,
          attempt_id: attemptId,
          code: failed ? 'LOGIN_FAILED' : 'MISSING_TOKEN',
          status: 0,
        });
        toast.error('로그인에 실패했어요. 다시 시도해주세요.');
        trackEvent('error_shown', {
          error_source: 'login',
          code: failed ? 'LOGIN_FAILED' : 'MISSING_TOKEN',
          status: 0,
        });
        navigate('/login', { replace: true });
        return;
      }

      const generation = getAnalyticsIdentityGeneration();
      // 사용자 정보를 조회해 온보딩 여부로 분기한다.
      void queryClient
        .fetchQuery({
          queryKey: QUERY_KEYS.GET_USER_INFO,
          queryFn: () => getUserInfo({ passiveAuth: true }),
          staleTime: 0,
          retry: false,
        })
        .then((user) => {
          if (!mountedRef.current || generation !== getAnalyticsIdentityGeneration()) return;
          // 게임에서 넘어온 로그인이면 출처와 신규 가입 여부를 붙여 게임별 가입 유입을 본다.
          const loginFrom = readLoginOrigin();
          // 동글맵 로그인 유도에서 왔으면 보던 화면으로 돌려보낸다. 신규 회원은 온보딩을 마친 뒤 돌아간다.
          const returnPath = readLoginReturnPath();
          rememberLogin(method);
          trackEvent('login_success', {
            method,
            attempt_id: attemptId,
            login_from: loginFrom,
            login_new_member: !user.onboarded,
          });
          if (user.onboarded) clearLoginOrigin();
          resetSurveyPromptForLogin();
          // 조회 결과를 캐시에 미리 심어, 이동한 페이지에서 useUserInfo가 중복 요청하지 않게 한다.
          queryClient.setQueryData(QUERY_KEYS.GET_USER_INFO, user);
          // 온보딩 미완료면 온보딩으로 강제, 완료 상태면 보던 화면(없으면 홈)으로. (교직원·외부인은 완료해도 학번이 없다)
          navigate(user.onboarded ? (returnPath ?? '/') : '/onboarding', { replace: true });
        })
        .catch((error: unknown) => {
          if (!mountedRef.current || generation !== getAnalyticsIdentityGeneration()) return;
          // 조회 실패 시 저장한 토큰을 정리하고 로그인으로 되돌린다.
          const role = getRoleFromAccessToken(accessToken);
          clearAuth();
          syncAnalyticsIdentity(isAdminRole(role) || role === null ? 'excluded' : 'allowed', null);
          trackEvent('login_failure', { method, attempt_id: attemptId, ...analyticsError('login', error) });
          toast.error('사용자 정보를 확인하지 못했어요. 다시 로그인해주세요.');
          trackEvent('error_shown', analyticsError('login', error));
          navigate('/login', { replace: true });
        });
    };

    void completeLogin();
  }, [searchParams, setSearchParams, navigate, queryClient, setAccessToken, clearAuth]);

  return <Loading />;
}
