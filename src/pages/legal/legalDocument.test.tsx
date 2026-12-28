import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import { PAGE_NAMES } from '@/constants/analytics';
import { LEGAL_PAGES, legalPageFor } from '@/constants/legal';
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '@/constants/links';
import { resolvePageMeta } from '@/utils/seo/pageMeta';

import home from '../../../index.html?raw';
import LegalDocument from './legalDocument';
import privacy from './privacy.md?raw';
import terms from './terms.md?raw';

it.each([
  ['privacy', PRIVACY_POLICY_URL, privacy],
  ['terms', TERMS_OF_SERVICE_URL, terms],
] as const)('%s 홈 링크, 공개 주소, 페이지명, 목차와 본문 일치', (kind, url, source) => {
  const { pathname, origin } = new URL(url);
  expect(origin).toBe('https://donggree.site');
  expect(home).toContain('href="' + url + '"');
  expect(legalPageFor(pathname)).toBe(kind);
  expect(PAGE_NAMES[pathname]).toBe(LEGAL_PAGES[kind].title);
  expect(resolvePageMeta(pathname)).toMatchObject({ indexable: true, canonical: url });
  expect(resolvePageMeta('/' + kind).canonical).toBe(url);
  const html = renderToStaticMarkup(<LegalDocument kind={kind} source={source} />);
  expect(html.match(/<section /g)).toHaveLength(13);
  expect(html).toContain('<time dateTime="2026-12-28">2026년 12월 28일</time>');
  expect(html).toContain('1.0.2 변경 안내');
  expect(html).not.toContain('2026년 12월 7일');
  expect(html).toContain('이전 버전 보기');
  expect(html.indexOf('이전 버전 보기')).toBeGreaterThan(html.indexOf('id="article-13"'));
  expect(html).toContain('href="mailto:');
  expect(html).not.toContain('__EMAIL__');
  for (let n = 1; n <= 13; n++) {
    expect(html).toContain('href="#article-' + n + '"');
    expect(html).toContain('id="article-' + n + '"');
  }
});

it('원문에 들어간 태그와 실행 가능한 링크는 텍스트로만 표시', () => {
  const html = renderToStaticMarkup(
    <LegalDocument kind="privacy" source={'소개\n\n## 제목\n\n<script>alert(1)</script> [위험](javascript:alert)'} />,
  );
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('href="javascript:');
});
