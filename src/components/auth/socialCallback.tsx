/** [로그인 복귀] 서버 상태에 따라 가입, 네이버 인증 계속, 연결 확인을 처리한다. */
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { cancelFlow, confirmFlow, fetchSocialFlow, linkExisting } from '@/apis/auth/social';
import Users from '@/assets/icons/users.svg?react';
import SocialLinkModal from '@/components/auth/socialLinkModal';
import Loading from '@/components/common/feedback/loading';
import StatusScreen from '@/components/common/feedback/statusScreen';
import Button from '@/components/common/inputs/button';
import ModalProvider from '@/components/common/overlays/modalProvider';
import OnBoardingModal from '@/components/onboarding/onBoardingModal';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation, useCoreQuery } from '@/hooks/customQuery';
import { WarningScreen } from '@/pages/exception/serverError';
import { hasSessionHint } from '@/stores/authStore';
import { useModalStore } from '@/stores/modalStore';
import type { TSocialFlow } from '@/types/auth/TSocialAccount';
import { markCallbackSanitized, syncAnalyticsIdentity, trackEvent, trackPageView } from '@/utils/analytics/analytics';
import { currentLoginAttempt } from '@/utils/auth/loginAttempt';
import { authUrl, forgetLogin, providerLabels } from '@/utils/auth/social';

const profilePath = '/my-page/profile';

export default function SocialCallback() {
  const [params] = useSearchParams();
  const [failed] = useState(() => params.has('error'));
  const [confirmReturn] = useState(() => params.get('social') === 'confirm');
  const [continueReturn] = useState(() => params.get('social') === 'continue');
  const tracked = useRef(false);
  const continued = useRef(false);
  const { data: flow, isError } = useCoreQuery(QUERY_KEYS.SOCIAL_FLOW, fetchSocialFlow, {
    enabled: !failed,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    window.history.replaceState(window.history.state, '', '/login/callback');
    markCallbackSanitized();
    if (!continueReturn) trackPageView('/login/callback', window.history.state?.key ?? 'default');
    if (failed && !tracked.current) {
      tracked.current = true;
      trackEvent('social_link_failure');
    }
  }, [continueReturn, failed]);
  useEffect(() => {
    if (failed || isError || !continueReturn || !flow?.awaitingNaverLink || continued.current) return;
    continued.current = true;
    window.location.replace(authUrl('NAVER', true));
  }, [continueReturn, failed, flow, isError]);
  useEffect(() => {
    if (!flow || !flow.signup || tracked.current) return;
    tracked.current = true;
    syncAnalyticsIdentity('allowed', null);
    const method = flow.target.toLowerCase();
    trackEvent('login_return', { method, attempt_id: currentLoginAttempt() });
    trackEvent('login_signup_pending', { method, attempt_id: currentLoginAttempt() });
  }, [flow]);

  if (failed || isError) return <SocialFailure />;
  if (continueReturn) return !flow || flow.awaitingNaverLink ? <Loading /> : <SocialFailure management />;
  if (flow?.awaitingNaverLink) return <SocialFailure management />;
  if (
    flow?.removal &&
    (!confirmReturn || !flow.management || flow.signup || !flow.verifyWith || flow.target === flow.verifyWith)
  ) {
    return <SocialFailure management={flow.management} removal />;
  }
  return flow ? <SocialDecision flow={flow} /> : <Loading />;
}

function SocialFailure({
  management = hasSessionHint(),
  removal = false,
  conflict = false,
}: {
  management?: boolean;
  removal?: boolean;
  conflict?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <main className="flex min-h-dvh flex-col">
      <WarningScreen
        title={removal ? '연결 해제 실패' : '계정 연결 실패'}
        message={
          conflict ? '이미 연결된 계정이에요. 다른 계정으로 시도해 주세요.' : '기존 로그인 수단으로 다시 시도해 주세요.'
        }
        action={management ? '프로필 관리로' : '로그인으로'}
        onAction={() => navigate(management ? profilePath : '/login', { replace: true })}
      />
    </main>
  );
}

function SocialDecision({ flow }: { flow: TSocialFlow }) {
  const closeModal = useModalStore((state) => state.closeModal);
  useEffect(
    () => () => {
      const { type } = useModalStore.getState();
      if (type === 'socialLink' || type === 'signupMatch') closeModal();
    },
    [closeModal],
  );
  const method = flow.target.toLowerCase();
  const destination = flow.management ? profilePath : '/login';
  const cancel = useCoreMutation(cancelFlow, { onSettled: () => window.location.replace(destination) });
  const link = useCoreMutation(linkExisting, {
    onError: () => {
      trackEvent('social_link_failure', { method });
      closeModal();
    },
    onSuccess: (_, body) => {
      trackEvent('social_link_start', { method });
      window.location.assign(authUrl(body.verifyWith, true));
    },
  });
  const {
    mutate: confirm,
    isPending: confirming,
    isError: confirmFailed,
    error: confirmError,
  } = useCoreMutation(confirmFlow, {
    retry: false,
    onError: () => trackEvent('social_link_failure', { method }),
    onSuccess: () => {
      if (flow.removal) forgetLogin(flow.target);
      trackEvent(flow.removal ? 'social_unlink_complete' : 'social_link_complete', { method });
      window.location.replace(
        flow.management ? profilePath : '/login/callback?login=success&resumed=1&method=' + method,
      );
    },
  });
  // 해제 동의는 프로필 모달에서 받았다. 서버가 재인증을 확인한 해제만 한 번 처리한다.
  const submitted = useRef(false);
  useEffect(() => {
    if (!flow.removal || submitted.current) return;
    submitted.current = true;
    confirm(flow);
  }, [confirm, flow]);
  const busy = cancel.isPending || confirming || link.isPending;
  if (link.isError || confirmFailed)
    return (
      <SocialFailure
        management={flow.management}
        removal={flow.removal}
        conflict={confirmError?.response?.data.code === 'AUTH409_1'}
      />
    );
  if (flow.removal) return <Loading />;
  if (flow.signup)
    return (
      <>
        <OnBoardingModal pending={flow} busy={busy} />
        <ModalProvider
          socialLink={
            <SocialLinkModal
              target={flow.target}
              busy={busy}
              onVerify={(verifyWith) => link.mutate({ verifyWith, version: flow.version })}
            />
          }
        />
      </>
    );
  const account = flow.verifyWith ? providerLabels[flow.verifyWith] + '로 확인한 동그리 계정' : '동그리 계정';
  return (
    <main className="flex min-h-dvh flex-col">
      <StatusScreen
        icon={<Users aria-hidden="true" className="size-10 shrink-0 lg:size-20" />}
        title={providerLabels[flow.target] + ' 로그인 연결'}
        message={
          <div className="flex flex-col gap-1 text-balance">
            <p>{account}의 기록은 그대로 유지돼요.</p>
            <p>두 방법 모두 이 계정으로 로그인할 수 있어요.</p>
          </div>
        }
      >
        <div className="grid w-full max-w-84 grid-cols-2 gap-4">
          <Button
            variant="outlined"
            className="disabled:cursor-not-allowed"
            disabled={busy}
            onClick={() => cancel.mutate(flow.version)}
          >
            취소
          </Button>
          <Button className="disabled:cursor-not-allowed" disabled={busy} onClick={() => confirm(flow)}>
            연결하기
          </Button>
        </div>
      </StatusScreen>
    </main>
  );
}
