/**
 * [공통 > SEO] 첫 HTML에 넣을 공개 화면·장소·동아리 정보
 * Cloudflare Worker(workers/seo-meta)가 index.html을 고쳐 쓸 때 쓰는 값이다. 카카오·네이버 수집기처럼
 * JS를 실행하지 않는 쪽도 화면별 제목·설명·canonical을 읽게 한다. 문구는 화면과 같은 SEO_PAGES·placePageMeta·clubPageMeta로 만든다.
 * 시즌 화면과 상세 주소는 본문(#root)까지 채운다.
 * 본문(#root)은 React가 첫 렌더링 때 통째로 갈아 끼운다(createRoot, 하이드레이션 아님).
 * 장소 설명·메뉴 등 회원 입력이 HTML에 그대로 들어가므로 모든 값은 여기서 이스케이프한다.
 */
import { CLUB_AFFILIATION_LABELS, CLUB_FIELD_LABELS } from '@/constants/club';
import {
  CLUB_PAGE_PATH,
  CLUBS_DESCRIPTION,
  DEFAULT_DESCRIPTION,
  getCanonicalUrl,
  getClubPagePath,
  getPlacePagePath,
  MAP_DESCRIPTION,
  PLACE_PAGE_PATH,
  SEO_MANAGED_ATTRIBUTE,
  SEO_PAGES,
  type TJsonLd,
} from '@/constants/seo';
import type { TClubDetail } from '@/types/club/TClub';
import type { TPlaceDetail } from '@/types/place/TPlace';
import { formatMenuPrice, sortMenusForDisplay } from '@/utils/place/placeMenu';
import { buildClubPageMeta, getClubImageUrl } from '@/utils/seo/clubPageMeta';
import { buildPlacePageMeta, getPlaceCategoryLabel } from '@/utils/seo/placePageMeta';

export type TDetailTarget = { kind: 'place' | 'club'; id: number; apiPath: string };
export type TSeoTarget = TDetailTarget | { kind: 'page'; path: string };

export type TInitialHtml = {
  title: string | null; // null이면 원본 제목 유지
  description: string;
  canonical: string | null; // null이면 canonical·og:url을 넣지 않음(검색 제외 주소)
  ogImage: string | null; // null이면 원본 공유 이미지(홈 캡처) 유지
  headHtml: string; // head 끝에 붙일 og:url·canonical·robots·JSON-LD
  bodyHtml: string | null; // #root 안에 넣을 본문. null이면 비워 둠
};

/** 첫 HTML에 정보를 넣을 주소인지 판정한다. 장소·동아리는 정보를 받을 API 경로도 돌려준다. */
export const matchSeoTarget = (pathname: string, pages = SEO_PAGES): TSeoTarget | null => {
  if (Object.hasOwn(pages, pathname)) return { kind: 'page', path: pathname };
  const place = PLACE_PAGE_PATH.exec(pathname);
  if (place?.[1]) return { kind: 'place', id: Number(place[1]), apiPath: `/api/places/${place[1]}` };
  const club = CLUB_PAGE_PATH.exec(pathname);
  if (club?.[1]) return { kind: 'club', id: Number(club[1]), apiPath: `/api/clubs/${club[1]}` };
  return null;
};

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);

// <script> 안의 JSON이 회원 입력의 </script>로 끊기지 않도록 <와 줄 구분 문자를 유니코드 이스케이프한다.
export const toScriptJson = (data: TJsonLd) =>
  JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

// 화면 전환 때 다시 만드는 요소에 관리 표시를 붙인다. 공유 주소는 기존 태그에서 갱신한다.
const managedHead = (canonical: string | null, jsonLd: TJsonLd[], noindex: boolean) =>
  [
    canonical ? `<meta property="og:url" content="${escapeHtml(canonical)}">` : '',
    noindex ? `<meta name="robots" content="noindex" ${SEO_MANAGED_ATTRIBUTE}>` : '',
    canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}" ${SEO_MANAGED_ATTRIBUTE}>` : '',
    ...jsonLd.map(
      (data) => `<script type="application/ld+json" ${SEO_MANAGED_ATTRIBUTE}>${toScriptJson(data)}</script>`,
    ),
  ].join('');

const ARTICLE_CLASS = 'mx-auto flex w-full max-w-[720px] flex-col gap-4 px-4 py-8 text-[#1F1F1F]';
const EYEBROW_CLASS = 'text-sm text-[#6B6B6B]';
const SECTION_TITLE_CLASS = 'text-base font-bold';
const LINK_CLASS = 'text-sm underline';

const paragraph = (text: string, className = 'whitespace-pre-line') =>
  `<p class="${className}">${escapeHtml(text.trim())}</p>`;
const section = (title: string, content: string) =>
  `<section class="flex flex-col gap-2"><h2 class="${SECTION_TITLE_CLASS}">${escapeHtml(title)}</h2>${content}</section>`;

export const buildPlaceBodyHtml = (place: TPlaceDetail) => {
  const parts = [
    paragraph(`동그리 동글맵 · ${getPlaceCategoryLabel(place)}`, EYEBROW_CLASS),
    `<h1 class="text-2xl font-bold">${escapeHtml(place.name.trim())}</h1>`,
  ];
  if (place.description?.trim()) parts.push(paragraph(place.description));
  if (place.reviewCount > 0 && place.averageRating !== null)
    parts.push(paragraph(`리뷰 ${place.reviewCount}개 · 평균 별점 ${place.averageRating.toFixed(1)}`));
  if (place.businessHours?.trim()) parts.push(section('영업시간', paragraph(place.businessHours)));
  if (place.menus.length > 0) {
    const items = sortMenusForDisplay(place.menus).map(
      (menu) =>
        `<li>${escapeHtml(`${menu.name.trim()} · ${formatMenuPrice(menu.price)}${menu.recommended ? ' · 추천' : ''}`)}</li>`,
    );
    parts.push(section('메뉴', `<ul class="flex flex-col gap-1">${items.join('')}</ul>`));
  }
  parts.push(`<p><a class="${LINK_CLASS}" href="/map">동글맵에서 동국대 주변 장소 더 보기</a></p>`);
  return `<article class="${ARTICLE_CLASS}">${parts.join('')}</article>`;
};

export const buildClubBodyHtml = (club: TClubDetail) => {
  const parts = [
    paragraph(`동그리 동아리 쇼핑 · 동국대 ${CLUB_AFFILIATION_LABELS[club.affiliation]}`, EYEBROW_CLASS),
    `<h1 class="text-2xl font-bold">${escapeHtml(club.name.trim())}</h1>`,
  ];
  if (club.fields.length > 0)
    parts.push(paragraph(`활동 분야: ${club.fields.map((field) => CLUB_FIELD_LABELS[field]).join(', ')}`));
  if (club.description.trim()) parts.push(paragraph(club.description));
  if (club.foundedDate) parts.push(paragraph(`창립일: ${club.foundedDate}`));
  if (club.roomLocation?.trim()) parts.push(paragraph(`동아리방: ${club.roomLocation}`));
  parts.push(`<p><a class="${LINK_CLASS}" href="/clubs">동아리 쇼핑에서 다른 동아리 보기</a></p>`);
  return `<article class="${ARTICLE_CLASS}">${parts.join('')}</article>`;
};

export const buildPlaceInitialHtml = (place: TPlaceDetail): TInitialHtml => {
  const meta = buildPlacePageMeta(place);
  const canonical = getCanonicalUrl(getPlacePagePath(place.id));
  return {
    title: meta.title ?? null,
    description: meta.description ?? MAP_DESCRIPTION,
    canonical,
    ogImage: null,
    headHtml: managedHead(canonical, meta.jsonLd ?? [], false),
    bodyHtml: buildPlaceBodyHtml(place),
  };
};

export const buildClubInitialHtml = (club: TClubDetail): TInitialHtml => {
  const meta = buildClubPageMeta(club);
  const canonical = getCanonicalUrl(getClubPagePath(club.id));
  return {
    title: meta.title ?? null,
    description: meta.description ?? CLUBS_DESCRIPTION,
    canonical,
    ogImage: getClubImageUrl(club),
    headHtml: managedHead(canonical, meta.jsonLd ?? [], false),
    bodyHtml: buildClubBodyHtml(club),
  };
};

/** 시즌 페이지의 첫 HTML에도 화면과 같은 제목, 부제와 사용법을 넣는다. */
export const buildStaticPageInitialHtml = (path: string, pages = SEO_PAGES): TInitialHtml | null => {
  if (!Object.hasOwn(pages, path)) return null;
  const page = pages[path];
  const keywords = page?.keywords
    ? '<meta name="keywords" content="' + escapeHtml(page.keywords.join(', ')) + '" ' + SEO_MANAGED_ATTRIBUTE + '>'
    : '';
  const bodyHtml =
    page?.name && page.tagline && page.description
      ? '<main class="' +
        ARTICLE_CLASS +
        '"><h1 class="text-2xl font-bold">' +
        escapeHtml(page.name) +
        '</h1>' +
        paragraph(page.tagline) +
        paragraph(page.description) +
        '</main>'
      : null;
  const canonical = getCanonicalUrl(path);
  return {
    title: page?.title ?? null,
    description: page?.description ?? DEFAULT_DESCRIPTION,
    canonical,
    ogImage: null,
    headHtml: keywords + managedHead(canonical, page?.jsonLd ?? [], false),
    bodyHtml,
  };
};

/** 없거나 숨긴 장소·동아리. 화면(NOT_INDEXED)과 같이 제목은 두고 검색에서만 뺀다. */
export const buildNotFoundInitialHtml = (target: TDetailTarget): TInitialHtml => ({
  title: null,
  description: target.kind === 'place' ? MAP_DESCRIPTION : CLUBS_DESCRIPTION,
  canonical: null,
  ogImage: null,
  headHtml: managedHead(null, [], true),
  bodyHtml: null,
});
