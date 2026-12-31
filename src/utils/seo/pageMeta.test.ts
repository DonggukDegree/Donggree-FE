/** [SEO 회귀] 공개 화면 목록·sitemap·robots·기본 설명 일치와 주소별 검색 정보 */
import { describe, expect, it, vi } from 'vitest';

import { PAGE_NAMES } from '@/constants/analytics';
import { buildSitemap, DEFAULT_DESCRIPTION, getPublicPages, HOME_TITLE, SEO_PAGES, SITE_URL } from '@/constants/seo';
import { buildStaticPageInitialHtml, matchSeoTarget } from '@/utils/seo/initialHtml';
import { resolvePageMeta, setPageMetaOverride } from '@/utils/seo/pageMeta';

import indexHtml from '../../../index.html?raw';
import robotsTxt from '../../../public/robots.txt?raw';
import sitemapXml from '../../../public/sitemap.xml?raw';

const publicPaths = Object.keys(SEO_PAGES);

describe('공개 화면 목록', () => {
  it('sitemap 주소가 공개 화면 목록과 같음', () => {
    const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1] ?? '');
    expect(locs.sort()).toEqual(publicPaths.map((path) => `${SITE_URL}${path}`).sort());
  });

  it('robots.txt가 공개 화면을 막지 않고 sitemap을 알림', () => {
    const disallowed = [...robotsTxt.matchAll(/^Disallow:\s*(\S+)/gm)].map((match) => match[1] ?? '');
    publicPaths
      .filter((path) => path !== '/')
      .forEach((path) => expect(disallowed.some((rule) => path.startsWith(rule))).toBe(false));
    expect(robotsTxt).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
    // 동글맵 장소별 주소는 서버가 만드는 sitemap으로 알린다.
    expect(robotsTxt).toContain(`Sitemap: ${SITE_URL}/api/sitemap/places.xml`);
    // 동아리별 주소도 서버가 만드는 sitemap으로 알린다.
    expect(robotsTxt).toContain(`Sitemap: ${SITE_URL}/api/sitemap/clubs.xml`);
  });

  it('공개 화면은 모두 등록된 페이지', () => {
    publicPaths.forEach((path) => expect(PAGE_NAMES[path]).toBeTruthy());
  });

  it('index.html 기본 설명이 DEFAULT_DESCRIPTION과 같고 원본에 noindex가 없음', () => {
    expect(indexHtml).toContain(`content="${DEFAULT_DESCRIPTION}"`);
    expect(indexHtml).not.toMatch(/name="robots"/);
  });

  it('index.html 원본 제목·공유 제목이 홈 검색 제목과 같음', () => {
    expect(indexHtml).toContain(`<title>${HOME_TITLE}</title>`);
    expect(indexHtml).toContain(`<meta property="og:title" content="${HOME_TITLE}" />`);
    expect(SEO_PAGES['/']?.title).toBe(HOME_TITLE);
  });
});

describe('시즌 서비스 공개 설정', () => {
  it.each([
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ])('어워즈 %s 만다라트 %s의 첫 HTML, 화면과 사이트맵이 일치한다', async (awards, mandalart) => {
    vi.stubEnv('VITE_FEATURE_AWARDS', String(awards));
    vi.stubEnv('VITE_FEATURE_MANDALART', String(mandalart));
    vi.resetModules();
    try {
      const { resolvePageMeta: resolve } = await import('@/utils/seo/pageMeta');
      const flags = { AWARDS: awards, MANDALART: mandalart };
      const pages = getPublicPages(flags);
      const xml = buildSitemap(flags);
      if (!awards && !mandalart) expect(xml.trim()).toBe(sitemapXml.trim());
      for (const [path, enabled, title] of [
        ['/awards', awards, '2026 올해의 어워즈 - 내가 고른 여섯 장으로 여는 연말 시상식 | 동그리'],
        ['/mandalart', mandalart, '2027 나의 만다라트 - 여덟 가지 목표로 그려보는 나의 새해 | 동그리'],
      ] as const) {
        const initial = buildStaticPageInitialHtml(path, pages);
        expect(xml.includes('<loc>' + SITE_URL + path + '</loc>')).toBe(enabled);
        expect(resolve(path).indexable).toBe(enabled);
        expect(Boolean(matchSeoTarget(path, pages))).toBe(enabled);
        if (!enabled) {
          expect(initial).toBeNull();
          continue;
        }
        expect(initial?.title).toBe(title);
        expect(initial?.description.length).toBeLessThanOrEqual(80);
        expect(initial?.bodyHtml).toContain('<h1');
        expect(initial?.bodyHtml).toContain(initial?.description);
        expect(initial?.headHtml).toContain('name="keywords"');
        expect(initial?.headHtml).toContain('WebApplication');
        expect(initial?.headHtml).not.toContain('noindex');
        expect(resolve(path)).toMatchObject({
          title,
          description: initial?.description,
          canonical: SITE_URL + path,
          indexable: true,
        });
      }
      expect(xml).not.toContain('/my-page');
      expect(resolve('/my-page/mandalart').indexable).toBe(false);
      expect(matchSeoTarget('/my-page/mandalart', pages)).toBeNull();
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

describe('주소별 검색 정보', () => {
  it('공개 화면은 대표 주소를 접속 주소와 무관하게 SITE_URL로 고정', () => {
    expect(resolvePageMeta('/')).toMatchObject({ indexable: true, canonical: 'https://donggree.site/' });
    expect(resolvePageMeta('/slitherlink').canonical).toBe('https://donggree.site/slitherlink');
  });

  it('공개 화면 제목은 40자, 설명은 80자 이내(네이버 서치어드바이저 권장 길이, 공백 포함)', () => {
    expect(HOME_TITLE.length).toBeLessThanOrEqual(40);
    expect(DEFAULT_DESCRIPTION.length).toBeLessThanOrEqual(80);
    publicPaths.forEach((path) => {
      expect(SEO_PAGES[path]?.title?.length ?? 0).toBeLessThanOrEqual(40);
      expect(SEO_PAGES[path]?.description?.length ?? 0).toBeLessThanOrEqual(80);
    });
  });

  it('검색 제목을 정한 공개 화면은 모두 사이트 이름으로 끝남', () => {
    publicPaths
      .map((path) => SEO_PAGES[path]?.title)
      .filter((title): title is string => Boolean(title))
      .forEach((title) => expect(title.endsWith(' | 동그리')).toBe(true));
  });

  it('설명이 없는 공개 화면(홈)은 기본 설명 사용', () => {
    expect(SEO_PAGES['/']?.description).toBeUndefined();
    expect(resolvePageMeta('/').description).toBe(DEFAULT_DESCRIPTION);
  });

  it('로그인·회원 전용·없는 주소는 검색 제외', () => {
    [
      '/login',
      '/graduation',
      '/roadmap',
      '/my-page',
      '/admin',
      '/no-such-page',
      'constructor',
      '/map/places/0',
      '/map/places/abc',
    ].forEach((path) => expect(resolvePageMeta(path)).toMatchObject({ indexable: false, canonical: null, jsonLd: [] }));
  });

  it('홈은 사이트 이름 구조화 데이터를 가짐', () => {
    const types = resolvePageMeta('/').jsonLd.map((json) => JSON.parse(json)['@type']);
    expect(types).toEqual(['WebSite', 'Organization']);
  });

  it('동글맵은 비로그인 공개 화면으로 검색에 노출', () => {
    expect(resolvePageMeta('/map')).toMatchObject({ indexable: true, canonical: 'https://donggree.site/map' });
    expect(resolvePageMeta('/map').title).toContain('동글맵');
  });

  it('동아리 쇼핑 목록·동아리 주소는 비로그인 공개 화면으로 노출하고, 등록·수정 화면은 검색 제외', () => {
    expect(resolvePageMeta('/clubs')).toMatchObject({
      indexable: true,
      canonical: 'https://donggree.site/clubs',
      title: '동아리 쇼핑 - 안전한 동국대 동아리 쇼핑은 동그리에서 | 동그리',
    });
    expect(resolvePageMeta('/clubs/12')).toMatchObject({
      indexable: true,
      canonical: 'https://donggree.site/clubs/12',
      title: null,
    });
    ['/clubs/0', '/clubs/abc'].forEach((path) => expect(resolvePageMeta(path).indexable).toBe(false));
    ['/clubs/register', '/clubs/edit', '/clubs/recruitment', '/clubs/requests/edit'].forEach((path) =>
      expect(resolvePageMeta(path).indexable).toBe(false),
    );
  });

  it('장소 주소는 장소별 대표 주소로 노출하고, 장소 정보가 오면 제목·설명·구조화 데이터를 덮음', () => {
    expect(resolvePageMeta('/map/places/12')).toMatchObject({
      indexable: true,
      canonical: 'https://donggree.site/map/places/12',
      title: null,
      jsonLd: [],
    });
    const release = setPageMetaOverride('/map/places/12', {
      title: '동국반점 | 동글맵 | 동그리',
      description: '설명',
      jsonLd: [{ '@type': 'Restaurant' }],
    });
    expect(resolvePageMeta('/map/places/12')).toMatchObject({
      title: '동국반점 | 동글맵 | 동그리',
      description: '설명',
    });
    expect(JSON.parse(resolvePageMeta('/map/places/12').jsonLd[0] ?? '{}')['@type']).toBe('Restaurant');
    // 다른 주소에는 적용하지 않고, 해제하면 기본값으로 돌아감
    expect(resolvePageMeta('/map/places/13').title).toBeNull();
    release();
    expect(resolvePageMeta('/map/places/12').title).toBeNull();
  });

  it('없는 장소(404)는 검색 제외', () => {
    const release = setPageMetaOverride('/map/places/99', { indexable: false });
    expect(resolvePageMeta('/map/places/99')).toMatchObject({ indexable: false, canonical: null, jsonLd: [] });
    release();
  });
});
