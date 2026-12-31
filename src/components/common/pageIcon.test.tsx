/** [공용] 페이지 그림과 PWA 전용 캐릭터의 공개 조건을 따로 검증한다. */
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it.each([
  ['false', 'false', 'false', false, false],
  ['true', 'false', 'false', true, false],
  ['false', 'true', 'false', false, false],
  ['true', 'true', 'false', true, false],
  ['false', 'false', 'true', false, true],
  ['true', 'true', 'true', true, true],
] as const)(
  '로드맵 %s, 바텀바 %s, PWA %s에서 제목과 프로필 및 로딩 그림 구분',
  async (roadmap, bar, pwa, page, character) => {
    vi.stubEnv('VITE_FEATURE_ROADMAP', roadmap);
    vi.stubEnv('VITE_FEATURE_BOTTOM_BAR', bar);
    vi.stubEnv('VITE_FEATURE_PWA', pwa);
    vi.stubEnv('VITE_FEATURE_REDESIGN', pwa);
    vi.stubEnv('VITE_PAGE_ICON_URL', '/icons/');
    const { default: PageIcon } = await import('@/components/common/pageIcon');
    const { default: Loading } = await import('@/components/common/feedback/loading');
    const { default: MemberAvatar } = await import('@/components/common/memberAvatar');
    const html = renderToStaticMarkup(<PageIcon name="roadmap" fallback={<span>기존 그림</span>} />);
    expect(html.includes('/icons/roadmap.webp')).toBe(page);
    expect(html.includes('기존 그림')).toBe(!page);
    expect(renderToStaticMarkup(<Loading />).includes('/icons/loading-walk.webp')).toBe(character);
    expect(renderToStaticMarkup(<MemberAvatar stage={2} className="h-8" />).includes('/icons/profile-2.webp')).toBe(
      character,
    );
  },
);
