/** [동글맵] 장소 목록 시트·PC 패널, 지도 레벨 범위와 확대·축소·북마크 목록·학교 이동·장소 추가 버튼, 장소 주소·검색용 장소 링크 표시 검사 */
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { TPlaceSummary } from '@/types/place/TPlace';

const state = vi.hoisted(() => ({
  mapProps: {} as Record<string, unknown>,
  places: [] as TPlaceSummary[],
  bookmarkIds: [] as number[],
  isGuest: false,
}));

vi.mock('react-kakao-maps-sdk', () => ({
  useKakaoLoader: () => [false, undefined],
  Map: (props: Record<string, unknown>) => {
    state.mapProps = props;
    return <div data-testid="kakao-map" />;
  },
  MarkerClusterer: () => null,
  CustomOverlayMap: () => null,
}));
vi.mock('@/hooks/place/usePlaces', () => ({
  default: () => ({ data: state.places, isError: false, error: null, refetch: vi.fn() }),
}));
vi.mock('@/hooks/place/usePlaceBookmarks', () => ({
  useBookmarkedPlaceIds: () => state.bookmarkIds,
  useTogglePlaceBookmark: () => vi.fn(),
}));
vi.mock('@/hooks/place/usePlaceDetail', () => ({
  default: () => ({ data: undefined, isPending: true, isError: false, error: null }),
}));
vi.mock('@/hooks/auth/usePublicViewer', () => ({
  default: () => ({
    user: state.isGuest
      ? undefined
      : { memberType: 'STUDENT', staffApproved: false, identityVerified: false, schoolEmailVerified: false },
    isGuest: state.isGuest,
  }),
}));

const place = (id: number, name: string, averageRating: number | null, reviewCount: number): TPlaceSummary => ({
  id,
  name,
  category: 'RESTAURANT',
  subCategory: 'KOREAN',
  latitude: 37.558,
  longitude: 127.0,
  averageRating,
  reviewCount,
  tags: [],
});

const render = async (path = '/map') => {
  const { default: DonggleMap } = await import('@/pages/map');
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="map" element={<DonggleMap />}>
          <Route path="places/:placeId" />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
};

describe('동글맵 지도', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_KAKAO_MAP_KEY', 'test-key');
    state.mapProps = {};
    state.places = [];
    state.bookmarkIds = [];
    state.isGuest = false;
  });

  it('레벨 3에서 시작하고 SDK minLevel(카카오 최대 축소)로 레벨 6까지만 축소 허용', async () => {
    await render();
    expect(state.mapProps.level).toBe(3);
    expect(state.mapProps.minLevel).toBe(6);
    // SDK의 maxLevel은 카카오 최소 레벨(최대 확대)이라 지정하면 확대가 막힌다.
    expect(state.mapProps).not.toHaveProperty('maxLevel');
  });

  it('확대·축소·내 위치·학교 이동 버튼과 사용 설명 버튼을 표시', async () => {
    const html = await render();
    expect(html).toContain('aria-label="지도 확대"');
    expect(html).toContain('aria-label="지도 축소"');
    expect(html).toContain('aria-label="내 위치로 이동"');
    expect(html).toContain('aria-label="학교로 이동"');
    expect(html).toContain('aria-label="동글맵 사용 설명"');
    expect(html).toContain('aria-label="장소 추가"');
    expect(html).toContain('아직 등록된 장소가 없어요.');
    expect(html).toContain('aria-label="북마크 목록"');
    // 쌓이는 순서: 확대·축소 → 북마크 목록 → 내 위치 → 학교 이동 → 장소 추가(맨 아래)
    expect(html.indexOf('지도 축소')).toBeLessThan(html.indexOf('북마크 목록'));
    expect(html.indexOf('북마크 목록')).toBeLessThan(html.indexOf('내 위치로 이동'));
    expect(html.indexOf('내 위치로 이동')).toBeLessThan(html.indexOf('학교로 이동'));
    expect(html.indexOf('학교로 이동')).toBeLessThan(html.indexOf('장소 추가'));
    // 장소 추가 버튼 왼쪽에 등록 적립 말풍선
    expect(html).toContain('aria-describedby="place-add-tooltip"');
    expect(html).toMatch(
      /role="tooltip" class="[^"]*right-full[^"]*group-hover:opacity-100[^"]*">.*장소 등록 시 500P 적립!/,
    );
  });

  it('지도 키가 없으면 SDK를 부르지 않고 안내만 표시', async () => {
    vi.stubEnv('VITE_KAKAO_MAP_KEY', '');
    const html = await render();
    expect(html).toContain('지도를 불러오지 못했어요.');
    expect(html).not.toContain('kakao-map');
  });

  it('장소 주소로 들어오면 장소 정보 시트를 열고, 비회원에게 들어오자마자 로그인 유도를 띄우지 않음', async () => {
    state.isGuest = true;
    const html = await render('/map/places/7');
    expect(html).toContain('aria-label="장소 정보"');
    expect(html).not.toContain('로그인하고 더 많은 정보 보기');
  });

  it('검색엔진이 따라갈 장소 주소 링크를 목록에 별점 높은 순으로 렌더', async () => {
    state.places = [place(3, '동국반점', null, 0), place(4, '충무로 카페', 4.5, 2), place(5, '필동 국밥', 4.5, 7)];
    const html = await render();
    expect(html).toContain('aria-label="동글맵 장소 목록"');
    expect([...html.matchAll(/href="\/map\/places\/(\d+)"/g)].map((match) => Number(match[1]))).toEqual([5, 4, 3]);
    expect(html).toContain('★4.5');
    expect(html).toContain('리뷰 없음');
  });

  it('모바일 시트는 접힌 채 버튼 줄을 두고, 지도 위 북마크·학교·장소 추가 버튼은 PC에서만 표시', async () => {
    const html = await render();
    expect(html).toContain('--map-sheet-height:80px');
    expect(html).toMatch(/북마크<\/button>.*장소 등록<\/button>.*학교<\/button>/);
    expect(html).toMatch(/aria-label="학교로 이동" class="hidden [^"]*lg:flex"/);
    expect(html).toMatch(
      /class="hidden lg:block"><div class="relative"><button type="button" aria-label="북마크 목록"/,
    );
    expect(html).toMatch(/class="group relative hidden lg:block"><button type="button" aria-label="장소 추가"/);
  });

  it('PC 패널은 펼친 채 시작하고 숨기기 손잡이를 둠. 장소를 고르면 목록은 가려 두기만 함', async () => {
    state.places = [place(7, '동국반점', null, 0)];
    expect(await render()).toMatch(/aria-label="목록 숨기기" aria-expanded="true"/);
    const html = await render('/map/places/7');
    expect(html).toMatch(/aria-label="장소 목록" class="[^"]* invisible"/);
    expect(html).toContain('href="/map/places/7"');
    // 링크로 바로 들어오면 접힌 시트 대신 중간 높이로 장소 정보를 보여준다.
    expect(html).toContain('--map-sheet-height:42%');
  });
});
