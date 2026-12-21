/** [라우팅] 공개 화면 게이트(동글맵·동아리 쇼핑): 비회원 열람, 로그인 회원 온보딩 강제, 서버 오류 구분 */
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PublicViewerRoute from '@/routes/publicViewerRoute';

const state = vi.hoisted(() => ({
  viewer: {
    user: undefined as { onboarded: boolean } | undefined,
    isGuest: true,
    isChecking: false,
    isError: false,
    isFetching: false,
    error: null as unknown,
    refetch: () => {},
  },
}));
vi.mock('@/hooks/auth/usePublicViewer', () => ({ default: () => state.viewer }));
vi.mock('@/pages/exception/serverError', () => ({ default: () => <p>서버 오류</p> }));
// 서버 렌더링에서는 실제 이동이 일어나지 않으므로 이동할 주소를 표시해 확인한다.
vi.mock('@/routes/redirect', () => ({ default: ({ to }: { to: string }) => <p>이동 {to}</p> }));

const render = (path = '/map/places/3') =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<PublicViewerRoute />}>
          <Route path="map" element={<p>지도 화면</p>}>
            <Route path="places/:placeId" />
          </Route>
          <Route path="clubs" element={<p>동아리 화면</p>} />
        </Route>
        <Route path="onboarding" element={<p>온보딩 화면</p>} />
        <Route path="login" element={<p>로그인 화면</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe('공개 화면 게이트(동글맵·동아리 쇼핑)', () => {
  beforeEach(() => {
    state.viewer = {
      user: undefined,
      isGuest: true,
      isChecking: false,
      isError: false,
      isFetching: false,
      error: null,
      refetch: () => {},
    };
  });

  it('비회원은 로그인 화면으로 보내지 않고 장소 주소를 그대로 보여줌', () => {
    expect(render()).toContain('지도 화면');
  });

  it('비회원은 동아리 쇼핑 목록도 로그인 없이 봄', () => {
    expect(render('/clubs?club=3')).toContain('동아리 화면');
  });

  it('온보딩 미완료 회원은 동아리 목록에서도 온보딩으로 이동', () => {
    state.viewer = { ...state.viewer, isGuest: false, user: { onboarded: false } };
    expect(render('/clubs')).toBe('<p>이동 /onboarding</p>');
  });

  it('온보딩을 마친 회원은 지도 표시', () => {
    state.viewer = { ...state.viewer, isGuest: false, user: { onboarded: true } };
    expect(render()).toContain('지도 화면');
  });

  it('온보딩 미완료 회원은 온보딩 화면으로 이동, 정보 갱신 중이면 로딩으로 기다림', () => {
    state.viewer = { ...state.viewer, isGuest: false, user: { onboarded: false } };
    expect(render()).toBe('<p>이동 /onboarding</p>');
    state.viewer.isFetching = true;
    const html = render();
    expect(html).toContain('불러오는 중');
    expect(html).not.toContain('이동');
    expect(html).not.toContain('지도 화면');
  });

  it('회원 확인 중에는 지도를 그리지 않고, 응답 없음·5xx는 서버 오류 화면', () => {
    state.viewer = { ...state.viewer, isGuest: false, isChecking: true };
    expect(render()).not.toContain('지도 화면');
    state.viewer = { ...state.viewer, isChecking: false, isError: true };
    expect(render()).toContain('서버 오류');
  });
});
