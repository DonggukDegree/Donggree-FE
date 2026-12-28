/**
 * [로그인] 페이지 (/login)
 * 활성화된 로그인 수단과 최근 성공 수단을 표시한다. 인증 게이트(ProtectedRoute)에서 미인증으로 판단되면 이리로 온다.
 * 버튼을 누르면 백엔드의 OAuth2 진입점으로 이동하고, 인증이 끝나면 /login/callback으로 돌아온다.
 */
import { useEffect, useRef } from 'react';

import SocialLoginButton from '@/components/auth/socialLoginButton';
import { BrandLogo } from '@/components/common/brandLogo';
import { FEATURES } from '@/constants/features';
import type { TProvider } from '@/types/auth/TSocialAccount';
import { trackEvent } from '@/utils/analytics/analytics';
import { startLoginAttempt } from '@/utils/auth/loginAttempt';
import { activeProviders, authUrl, lastLogin } from '@/utils/auth/social';

export default function Login() {
  const leaving = useRef(false);
  const recent = lastLogin();
  const otherProviders = activeProviders().filter((provider) => provider !== 'KAKAO');
  useEffect(() => {
    const reset = () => {
      leaving.current = false;
    };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);
  const login = (provider: TProvider) => {
    if (leaving.current) return;
    leaving.current = true;
    trackEvent('login_click', { method: provider.toLowerCase(), attempt_id: startLoginAttempt() });
    window.location.assign(authUrl(provider));
  };

  // 로그인은 Layout 밖(전체 화면 배경)이라 셸이 적용되지 않는다. 카드 자체를 좁은 화면에 맞춘다.
  return (
    <div className="flex items-center justify-center min-h-dvh bg-primary-30 redesign:bg-page px-6 lg:px-0">
      <div className="w-full max-w-md lg:w-auto lg:max-w-none flex flex-col items-center gap-8 lg:gap-12 surface rounded-md bg-white py-12 lg:py-20 px-6 lg:px-42">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo className={FEATURES.PWA ? 'w-36 lg:w-60 max-w-full h-auto' : 'w-40 lg:w-80 max-w-full h-auto'} />
          <p className="text-body-s lg:text-body-m text-primary-60 max-lg:text-center break-keep text-balance">
            가장 쉽고 빠른 나만의 학업 로드맵, 동그리와 함께
          </p>
        </div>
        <div className="flex w-full flex-col">
          <SocialLoginButton
            provider="KAKAO"
            onClick={() => login('KAKAO')}
            recent={otherProviders.length > 0 && recent === 'kakao'}
          />
          {otherProviders.length > 0 && (
            <>
              <div className="my-6 flex items-center gap-4 text-body-s text-coolgray-60 lg:my-8">
                <span className="h-px flex-1 bg-coolgray-20" />
                또는
                <span className="h-px flex-1 bg-coolgray-20" />
              </div>
              <div className="flex flex-col gap-4">
                {otherProviders.map((provider) => (
                  <SocialLoginButton
                    key={provider}
                    provider={provider}
                    onClick={() => login(provider)}
                    recent={recent === provider.toLowerCase()}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
