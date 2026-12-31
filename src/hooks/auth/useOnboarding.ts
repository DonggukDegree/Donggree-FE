import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { postOnboarding } from '@/apis/auth/auth';
import { requestAccessToken } from '@/apis/auth/refreshAccessToken';
import { finishSignup } from '@/apis/auth/social';
import { getUserInfo } from '@/apis/user/user';
import { ERROR_CODE } from '@/constants/errorCodes';
import { STAFF_SIGNUP_MESSAGE } from '@/constants/memberType';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation } from '@/hooks/customQuery';
import { useAuthStore } from '@/stores/authStore';
import { useModalStore } from '@/stores/modalStore';
import type { TPostOnboardingRequest } from '@/types/auth/TPostOnboarding';
import type { TSocialFlow } from '@/types/auth/TSocialAccount';
import type { TResponseError } from '@/types/common';
import { trackEvent } from '@/utils/analytics/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { consumeLoginAttempt } from '@/utils/auth/loginAttempt';
import { clearLoginOrigin, readLoginOrigin, readLoginReturnPath } from '@/utils/auth/loginOrigin';
import { rememberLogin } from '@/utils/auth/social';
import { getErrorCode, getErrorMessage } from '@/utils/error';
import { resetSurveyPromptForLogin } from '@/utils/surveyPrompt';
import { onboardingMemberTypeParam } from '@/utils/user/memberType';

// 온보딩 정보 저장 훅
// 성공 시 사용자 정보 캐시를 무효화하고(온보딩 완료 반영) 홈(동글맵 로그인 유도에서 왔으면 보던 화면)으로 이동시킨다.
// onError를 직접 제공하므로(either/or) 공용 기본 토스트 대신 코드별로 분기 처리한다.
export default function useOnboarding(pending?: TSocialFlow) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const closeModal = useModalStore((state) => state.closeModal);

  return useCoreMutation(
    ({ createSeparate, ...body }: TPostOnboardingRequest & { createSeparate?: boolean }) =>
      pending ? finishSignup(pending.version, body, createSeparate) : postOnboarding(body),
    {
      onSuccess: async (_data, body) => {
        let sessionFailed = false;
        if (pending) {
          const method = pending.target.toLowerCase();
          const attemptId = consumeLoginAttempt();
          try {
            useAuthStore.getState().setAccessToken(await requestAccessToken());
            const user = await getUserInfo({ passiveAuth: true });
            queryClient.setQueryData(QUERY_KEYS.GET_USER_INFO, user);
            rememberLogin(method);
            resetSurveyPromptForLogin();
            trackEvent('login_success', {
              method,
              attempt_id: attemptId,
              login_from: readLoginOrigin(),
              login_new_member: true,
            });
          } catch {
            sessionFailed = true;
            useAuthStore.getState().clearAuth();
            trackEvent('login_failure', { method, attempt_id: attemptId, code: 'LOGIN_FAILED', status: 0 });
          }
        }
        // 신규 회원이 온보딩(회원 유형·이름·학번)을 마친 시점. 활성화 퍼널의 핵심 지표.
        trackEvent('onboarding_complete', {
          login_from: readLoginOrigin(),
          member_type: onboardingMemberTypeParam(body.memberType),
        });
        // 학생 인증 상태와 가입 때 고른 유형을 구분해 7일 내 요약 도달의 분모를 기록한다.
        if (body.memberType === 'STUDENT') trackEvent('student_onboarding_complete');
        if (sessionFailed) {
          toast.error('가입이 완료됐어요. 방금 가입한 방법으로 다시 로그인해 주세요.');
          navigate('/login', { replace: true });
          return;
        }
        // 동글맵 로그인 유도에서 가입했으면 보던 화면으로 돌려보낸다.
        const returnPath = readLoginReturnPath();
        clearLoginOrigin();
        if (!pending) void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.GET_USER_INFO });
        // 교직원은 관리자 승인 전까지 외부인과 같은 권한이라 승인 절차를 바로 안내한다.
        if (body.memberType === 'STAFF') toast.success(STAFF_SIGNUP_MESSAGE);
        navigate(returnPath ?? '/', { replace: Boolean(pending) });
      },
      onError: (error: TResponseError) => {
        const code = getErrorCode(error);
        // 가입 선택은 온보딩 모달에서 처리하고 오류나 가입 완료로 기록하지 않는다.
        if (pending && code === ERROR_CODE.SIGNUP_MATCH) return;
        trackErrorShown('onboarding', error);
        if (pending && (code === 'AUTH409_2' || code === 'AUTH409_1')) {
          toast.error('로그인 정보를 다시 확인해 주세요. 기존 회원은 가입 전에 계정을 연결할 수 있어요.');
          navigate('/login', { replace: true });
          return;
        }

        // 이미 온보딩 완료된 회원(다른 탭에서 먼저 완료한 레이스 등): 입력을 저장하지 않고 모달을 닫은 뒤 홈으로 보낸다.
        if (code === ERROR_CODE.ALREADY_ONBOARDED) {
          closeModal();
          navigate('/');
          return;
        }

        // 그 외(회원 없음 등 예기치 못한 경우)는 서버 메시지를 토스트로 안내한다.
        toast.error(getErrorMessage(error) ?? '온보딩 처리 중 오류가 발생했어요.');
      },
    },
  );
}
