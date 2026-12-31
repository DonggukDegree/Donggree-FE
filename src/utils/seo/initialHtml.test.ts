/** [공통 > SEO 회귀] 첫 HTML(Worker)에 넣는 공개 화면·장소·동아리 메타·본문과 이스케이프, Worker 경로 대조 */
import { describe, expect, it } from 'vitest';

import { DEFAULT_DESCRIPTION, getPublicPages, SEO_MANAGED_ATTRIBUTE, SEO_PAGES } from '@/constants/seo';
import type { TClubDetail } from '@/types/club/TClub';
import type { TPlaceDetail } from '@/types/place/TPlace';
import {
  buildClubInitialHtml,
  buildNotFoundInitialHtml,
  buildPlaceInitialHtml,
  buildStaticPageInitialHtml,
  escapeHtml,
  matchSeoTarget,
  toScriptJson,
} from '@/utils/seo/initialHtml';

import wranglerToml from '../../../workers/seo-meta/wrangler.toml?raw';

const place = (overrides: Partial<TPlaceDetail> = {}): TPlaceDetail => ({
  id: 12,
  name: '동국반점',
  category: 'RESTAURANT',
  subCategory: 'CHINESE',
  latitude: 37.5581,
  longitude: 127.0002,
  averageRating: 4.25,
  reviewCount: 3,
  tags: [],
  businessHours: '매일 11:00~21:00',
  description: '짜장면이 맛있는\n학교 앞 중국집',
  menus: [
    { name: '짬뽕', price: 9000, recommended: false },
    { name: '짜장면', price: 7000, recommended: true },
    { name: '탕수육', price: null, recommended: false },
  ],
  createdAt: '2026-11-01T10:00:00',
  updatedAt: '2026-11-02T10:00:00',
  version: 1,
  registrantNickname: '김아코',
  registrantStaff: false,
  ...overrides,
});

const club = (overrides: Partial<TClubDetail> = {}) =>
  ({
    id: 7,
    name: '동국 밴드부',
    affiliation: 'CENTRAL',
    fields: ['PERFORMANCE'],
    registration: 'OFFICIAL',
    activityConfirmed: true,
    totalMemberCount: 40,
    foundedDate: '2001-03-01',
    recruitment: null,
    description: '교내 대표\n밴드 동아리예요.',
    generation: null,
    activityStartDate: null,
    activityEndDate: null,
    roomLocation: '학생회관 301호',
    generationMemberCount: null,
    images: [
      { id: 1, url: '/api/clubs/images/a.webp' },
      { id: 2, url: 'https://img.donggree.site/b.webp' },
    ],
    representativeImageId: 2,
    previousRecruitment: null,
    officers: [{ role: '회장', department: '컴퓨터공학과', name: '김동글' }],
    links: [],
    canEditDirectly: false,
    firstRegistrationRewardAvailable: false,
    favoriteCount: 0,
    updatedAt: '2026-12-01T09:00:00',
    ...overrides,
  }) as unknown as TClubDetail;

describe('첫 HTML 대상 주소', () => {
  it('장소·동아리 숫자 주소만 정보 API와 연결', () => {
    expect(matchSeoTarget('/map/places/12')).toEqual({ kind: 'place', id: 12, apiPath: '/api/places/12' });
    expect(matchSeoTarget('/clubs/7')).toEqual({ kind: 'club', id: 7, apiPath: '/api/clubs/7' });
  });

  it('공개 화면은 API 없이 화면 주소로', () => {
    Object.keys(SEO_PAGES).forEach((path) => expect(matchSeoTarget(path)).toEqual({ kind: 'page', path }));
  });

  it('쓰기 화면·회원 전용 화면·잘못된 번호는 대상 아님', () => {
    [
      '/map/places',
      '/map/places/0',
      '/map/places/12/edit',
      '/clubs/register',
      '/clubs/07',
      '/login',
      '/my-page',
    ].forEach((path) => expect(matchSeoTarget(path)).toBeNull());
  });

  it('Worker 경로(wrangler.toml)가 공개 화면·장소·동아리 주소를 모두 덮음', () => {
    const patterns = [...wranglerToml.matchAll(/^\s*\{ pattern = "([^"]+)"/gm)].map((match) => match[1] ?? '');
    const covered = (path: string) =>
      patterns.some((pattern) => {
        const url = `donggree.site${path}`;
        return pattern.endsWith('*') ? url.startsWith(pattern.slice(0, -1)) : url === pattern;
      });
    [...Object.keys(getPublicPages({ AWARDS: true, MANDALART: true })), '/map/places/12', '/clubs/7'].forEach((path) =>
      expect(covered(path), path).toBe(true),
    );
  });
});

describe('공개 화면 첫 HTML', () => {
  it('화면별 제목·설명·canonical·JSON-LD를 넣고 본문은 비움', () => {
    const html = buildStaticPageInitialHtml('/slitherlink');
    expect(html).toMatchObject({
      title: SEO_PAGES['/slitherlink']?.title,
      description: SEO_PAGES['/slitherlink']?.description,
      canonical: 'https://donggree.site/slitherlink',
      ogImage: null,
      bodyHtml: null,
    });
    expect(html?.headHtml).toContain('<link rel="canonical" href="https://donggree.site/slitherlink"');
    expect(html?.headHtml).toContain('"name":"울타리치기"');
  });

  it('설명이 없는 화면은 기본 설명, 공개 화면이 아니면 null', () => {
    expect(buildStaticPageInitialHtml('/')?.description).toBe(DEFAULT_DESCRIPTION);
    expect(buildStaticPageInitialHtml('/login')).toBeNull();
  });

  it('공개 화면은 모두 제목이 있음(첫 HTML에 홈 제목이 남지 않게, 길이는 pageMeta.test.ts가 확인)', () => {
    Object.entries(SEO_PAGES).forEach(([path, page]) => expect(page.title, path).toBeDefined());
  });
});

describe('장소 첫 HTML', () => {
  it('제목·설명·canonical·og:url·JSON-LD를 화면과 같은 값으로', () => {
    const html = buildPlaceInitialHtml(place());
    expect(html.title).toBe('동국반점 - 동국대생이 추천하는 충무로 중식 맛집 | 동그리');
    expect(html.description).toContain('동국대 근처 음식점 · 중식 동국반점.');
    expect(html.canonical).toBe('https://donggree.site/map/places/12');
    expect(html.ogImage).toBeNull();
    expect(html.headHtml).toContain('<meta property="og:url" content="https://donggree.site/map/places/12">');
    expect(html.headHtml).toContain(
      `<link rel="canonical" href="https://donggree.site/map/places/12" ${SEO_MANAGED_ATTRIBUTE}>`,
    );
    expect(html.headHtml).toContain(`<script type="application/ld+json" ${SEO_MANAGED_ATTRIBUTE}>`);
    expect(html.headHtml).not.toContain('noindex');
  });

  it('본문에 장소명·분류·설명·평점·영업시간·추천 메뉴 우선 메뉴 목록', () => {
    const body = buildPlaceInitialHtml(place()).bodyHtml ?? '';
    expect(body).toContain('<h1 class="text-2xl font-bold">동국반점</h1>');
    expect(body).toContain('동그리 동글맵 · 음식점 · 중식');
    expect(body).toContain('짜장면이 맛있는\n학교 앞 중국집');
    expect(body).toContain('리뷰 3개 · 평균 별점 4.3');
    expect(body).toContain('매일 11:00~21:00');
    expect(body.indexOf('짜장면 · 7,000원 · 추천')).toBeLessThan(body.indexOf('짬뽕 · 9,000원'));
    expect(body).toContain('탕수육 · 가격 변동');
    expect(body).toContain('href="/map"');
  });

  it('없는 값은 칸을 만들지 않음', () => {
    const body =
      buildPlaceInitialHtml(
        place({ description: null, businessHours: '  ', menus: [], reviewCount: 0, averageRating: null }),
      ).bodyHtml ?? '';
    expect(body).not.toContain('영업시간');
    expect(body).not.toContain('메뉴');
    expect(body).not.toContain('리뷰');
  });

  it('회원 입력의 태그·따옴표는 본문·JSON-LD에서 실행되지 않게 이스케이프', () => {
    const attack = '</script><img src=x onerror="alert(1)">';
    const html = buildPlaceInitialHtml(place({ name: attack, description: attack }));
    expect(html.bodyHtml).not.toContain('<img');
    expect(html.bodyHtml).toContain('&lt;/script&gt;&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    const scripts = html.headHtml.match(/<\/script>/g) ?? [];
    expect(scripts).toHaveLength(1); // JSON-LD 자신의 닫는 태그만
    expect(html.headHtml).not.toContain('<img');
  });
});

describe('동아리 첫 HTML', () => {
  it('대표 사진을 공유 이미지로, 본문은 소속·분야·소개·창립일·동아리방', () => {
    const html = buildClubInitialHtml(club());
    expect(html.title).toBe('동국 밴드부 - 교내 중앙동아리 동국대 안전한 동아리 모집 | 동그리');
    expect(html.canonical).toBe('https://donggree.site/clubs/7');
    expect(html.ogImage).toBe('https://img.donggree.site/b.webp');
    const body = html.bodyHtml ?? '';
    expect(body).toContain('<h1 class="text-2xl font-bold">동국 밴드부</h1>');
    expect(body).toContain('동그리 동아리 쇼핑 · 동국대 교내 중앙동아리');
    expect(body).toContain('활동 분야: ');
    expect(body).toContain('창립일: 2001-03-01');
    expect(body).toContain('동아리방: 학생회관 301호');
    expect(body).toContain('href="/clubs"');
  });

  it('운영진 이름·학과는 첫 HTML에 넣지 않음', () => {
    const html = buildClubInitialHtml(club());
    expect(`${html.headHtml}${html.bodyHtml}`).not.toContain('김동글');
    expect(`${html.headHtml}${html.bodyHtml}`).not.toContain('컴퓨터공학과');
  });

  it('사진이 없으면 원본 공유 이미지 유지', () => {
    expect(buildClubInitialHtml(club({ images: [], representativeImageId: null })).ogImage).toBeNull();
  });
});

describe('없는 장소·동아리', () => {
  it('검색 제외 표시만 넣고 제목·본문·canonical은 두지 않음', () => {
    const html = buildNotFoundInitialHtml({ kind: 'place', id: 99, apiPath: '/api/places/99' });
    expect(html.title).toBeNull();
    expect(html.canonical).toBeNull();
    expect(html.bodyHtml).toBeNull();
    expect(html.headHtml).toBe(`<meta name="robots" content="noindex" ${SEO_MANAGED_ATTRIBUTE}>`);
  });
});

describe('이스케이프', () => {
  it('HTML 특수 문자 5종', () => {
    expect(escapeHtml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&#39;');
  });

  it('script 안 JSON은 <와 줄 구분 문자를 유니코드로, 값은 그대로 복원', () => {
    const separators = String.fromCharCode(0x2028, 0x2029);
    const data = { name: `</script>${separators}` };
    const json = toScriptJson(data);
    expect(json).not.toContain('<');
    [...separators].forEach((char) => expect(json).not.toContain(char));
    expect(JSON.parse(json)).toEqual(data);
  });
});
