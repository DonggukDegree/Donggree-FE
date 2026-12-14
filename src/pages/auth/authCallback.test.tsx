/** [로그인 > 콜백] 기존 및 새 서버의 로그인 결과, 실패·정지 분기 검증 */
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AuthCallback from '@/pages/auth/authCallback';
import { useAuthStore } from '@/stores/authStore';

const mocks = vi.hoisted(() => ({
  effects: [] as Array<() => void | (() => void)>,
  params: new URLSearchParams(),
  navigate: vi.fn(),
  setSearchParams: vi.fn(),
  requestAccessToken: vi.fn(),
  fetchQuery: vi.fn(),
  setQueryData: vi.fn(),
  returnPath: undefined as string | undefined,
  trackPageView: vi.fn(),
  trackEvent: vi.fn(),
  replaceState: vi.fn(),
}));

vi.mock('react', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useEffect: (effect: () => void | (() => void)) => mocks.effects.push(effect),
}));
vi.mock('react-router-dom', () => ({
  useNavigate: () => mocks.navigate,
  useSearchParams: () => [mocks.params, mocks.setSearchParams],
}));
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ fetchQuery: mocks.fetchQuery, setQueryData: mocks.setQueryData }),
}));
vi.mock('@/apis/auth/refreshAccessToken', () => ({ requestAccessToken: mocks.requestAccessToken }));
vi.mock('@/apis/user/user', () => ({ getUserInfo: vi.fn() }));
vi.mock('@/components/common/feedback/loading', () => ({ default: () => null }));
vi.mock('@/utils/auth/loginAttempt', () => ({ consumeLoginAttempt: () => 'attempt-test' }));
vi.mock('@/utils/auth/loginOrigin', () => ({
  clearLoginOrigin: vi.fn(),
  readLoginOrigin: () => (mocks.returnPath ? 'map' : undefined),
  readLoginReturnPath: () => mocks.returnPath,
}));
vi.mock('@/utils/surveyPrompt', () => ({ resetSurveyPromptForLogin: vi.fn() }));
vi.mock('@/utils/analytics/analytics', () => ({
  getAnalyticsIdentityGeneration: () => 0,
  markCallbackSanitized: vi.fn(),
  syncAnalyticsIdentity: vi.fn(),
  trackEvent: mocks.trackEvent,
  trackPageView: mocks.trackPageView,
}));
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }) }));

const startCallback = (query: string) => {
  mocks.params = new URLSearchParams(query);
  mocks.effects.length = 0;
  renderToStaticMarkup(<AuthCallback />);
  return mocks.effects.map((effect) => effect());
};

describe('카카오 로그인 콜백', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.returnPath = undefined;
    useAuthStore.getState().clearAuth();
    vi.stubGlobal('window', { history: { state: null, replaceState: mocks.replaceState } });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('URL부터 정리한 뒤 쿠키로 액세스 토큰을 받아 신규 회원을 온보딩으로 보낸다', async () => {
    let issueToken!: (token: string) => void;
    mocks.requestAccessToken.mockReturnValue(
      new Promise<string>((resolve) => {
        issueToken = resolve;
      }),
    );
    mocks.fetchQuery.mockResolvedValue({ onboarded: false });

    const [cleanup] = startCallback('login=success&accessToken=unexpected-legacy-token');

    expect(mocks.replaceState).toHaveBeenCalledWith(null, '', '/login/callback');
    expect(mocks.requestAccessToken).toHaveBeenCalledOnce();
    expect(mocks.fetchQuery).not.toHaveBeenCalled();
    expect(mocks.trackPageView).not.toHaveBeenCalled();
    // StrictMode의 effect 재실행에도 액세스 토큰을 한 번만 요청한다.
    cleanup?.();
    mocks.effects.forEach((effect) => effect());
    issueToken('fresh-token');

    await vi.waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith('/onboarding', { replace: true }));
    expect(useAuthStore.getState().accessToken).toBe('fresh-token');
    expect(mocks.requestAccessToken).toHaveBeenCalledOnce();
  });

  it('기존 서버가 전달한 토큰도 처리하고 기존 회원을 보던 곳으로 돌려보낸다', async () => {
    mocks.fetchQuery.mockResolvedValue({ onboarded: true });
    mocks.returnPath = '/map/places/1';
    startCallback('accessToken=legacy-token');

    await vi.waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith('/map/places/1', { replace: true }));
    expect(useAuthStore.getState().accessToken).toBe('legacy-token');
    expect(mocks.requestAccessToken).not.toHaveBeenCalled();
  });

  it('갱신 쿠키를 쓸 수 없으면 토큰이나 사용자 조회 없이 로그인으로 돌아간다', async () => {
    mocks.requestAccessToken.mockRejectedValue(new Error('missing cookie'));
    startCallback('login=success');

    await vi.waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith('/login', { replace: true }));
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(mocks.fetchQuery).not.toHaveBeenCalled();
  });

  it.each([
    ['error=oauth_failed', '/login'],
    ['suspendedUntil=2026-12-20T12:00&suspensionDays=6&suspensionByReport=true', '/'],
    ['', '/login'],
  ])('실패·정지·직접 진입에서는 쿠키 갱신 요청을 하지 않는다: %s', (query, destination) => {
    startCallback(query);
    expect(mocks.navigate).toHaveBeenCalledWith(destination, { replace: true });
    expect(mocks.requestAccessToken).not.toHaveBeenCalled();
    expect(mocks.fetchQuery).not.toHaveBeenCalled();
  });
});
