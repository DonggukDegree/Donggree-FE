/** [SEO 회귀] 공개 화면 목록·sitemap·robots·기본 설명 일치와 주소별 검색 정보 */
import { describe, expect, it } from 'vitest';

import { PAGE_NAMES } from '@/constants/analytics';
import { DEFAULT_DESCRIPTION, SEO_PAGES, SITE_URL } from '@/constants/seo';
import { resolvePageMeta } from '@/utils/seo/pageMeta';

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
  });

  it('공개 화면은 모두 등록된 페이지', () => {
    publicPaths.forEach((path) => expect(PAGE_NAMES[path]).toBeTruthy());
  });

  it('index.html 기본 설명이 DEFAULT_DESCRIPTION과 같고 원본에 noindex가 없음', () => {
    expect(indexHtml).toContain(`content="${DEFAULT_DESCRIPTION}"`);
    expect(indexHtml).not.toMatch(/name="robots"/);
  });
});

describe('주소별 검색 정보', () => {
  it('공개 화면은 대표 주소를 접속 주소와 무관하게 SITE_URL로 고정', () => {
    expect(resolvePageMeta('/')).toMatchObject({ indexable: true, canonical: 'https://donggree.site/' });
    expect(resolvePageMeta('/slitherlink').canonical).toBe('https://donggree.site/slitherlink');
  });

  it('설명이 없는 공개 화면은 기본 설명 사용', () => {
    expect(resolvePageMeta('/faq').description).toBe(DEFAULT_DESCRIPTION);
  });

  it('로그인·회원 전용·없는 주소는 검색 제외', () => {
    ['/login', '/graduation', '/map', '/my-page', '/admin', '/no-such-page', 'constructor'].forEach((path) =>
      expect(resolvePageMeta(path)).toMatchObject({ indexable: false, canonical: null, jsonLd: [] }),
    );
  });

  it('홈은 사이트 이름 구조화 데이터를 가짐', () => {
    const types = resolvePageMeta('/').jsonLd.map((json) => JSON.parse(json)['@type']);
    expect(types).toEqual(['WebSite', 'Organization']);
  });
});
