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
  expect(html).toContain(LEGAL_PAGES[kind].update);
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

it('개인정보처리방침은 로그인 수단별 정보와 연동 해제 및 탈퇴 시 처리 기준을 안내', () => {
  const html = renderToStaticMarkup(<LegalDocument kind="privacy" source={privacy} />);
  expect(html).toContain('카카오 회원번호와 카카오 계정 이메일 주소');
  expect(html).toContain('Google 계정 식별자만 회원 정보에 저장');
  expect(html).toContain('네이버에서 제공하는 회원 고유 식별자');
  expect(html).toContain('연동을 해제하면 해당 로그인 수단의 계정 식별자를 삭제');
  expect(html).toContain('탈퇴 당시 연결된 모든 로그인 수단');
  expect(html).toContain('이용 정지 여부를 확인하는 용도로만 탈퇴 후 1년간 보관');
});

it('개인정보처리방침은 수강 로드맵의 저장과 파기 기준을 1월 2일 시행으로 안내', () => {
  const html = renderToStaticMarkup(<LegalDocument kind="privacy" source={privacy} />);
  expect(html).toContain('1.0.3 변경 안내');
  expect(html).toContain('<time dateTime="2027-01-02">2027년 1월 2일</time>');
  expect(html).toContain('학생이 선택한 학과와 과정, 학기별 수강 계획');
  expect(html).toContain('수강 계획, 저장한 만다라트는 탈퇴 시 지체 없이 파기');
  expect(html).toContain('첫 저장 시각을 브라우저에 기록');
});

it('서비스 이용약관은 기존 버전과 부칙의 시행일을 유지', () => {
  const html = renderToStaticMarkup(<LegalDocument kind="terms" source={terms} />);
  expect(html).toContain('1.0.2 변경 안내');
  expect(html).toContain('<time dateTime="2026-12-31">2026년 12월 31일</time>');
  expect(terms).toContain('이 약관은 ' + LEGAL_PAGES.terms.effectiveLabel + '부터 시행합니다.');
});

it('원문에 들어간 태그와 실행 가능한 링크는 텍스트로만 표시', () => {
  const html = renderToStaticMarkup(
    <LegalDocument kind="privacy" source={'소개\n\n## 제목\n\n<script>alert(1)</script> [위험](javascript:alert)'} />,
  );
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('href="javascript:');
});
