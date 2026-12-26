/**
 * [공통 > SEO] 검색에 내보낼 공개 화면 목록과 화면별 제목·설명·구조화 데이터(JSON-LD)
 * 여기 없는 화면(로그인·404·회원 전용)은 검색 제외(noindex)로 둔다. 동글맵 장소·동아리 주소는 각 상세 정보로 따로 만든다.
 * 기본 목록은 public/sitemap.xml과 대조한다. 시즌 서비스는 공개 빌드에서만 추가한다. index.html의 기본 설명과 같게 유지한다(seo.test.ts로 대조).
 * 미니 게임은 공식 게임으로 오해받지 않도록 "동그리가 만든"을 밝힌다.
 */
import type { seasonalFeatures } from './seasonalFeatures';

export const SITE_URL = 'https://donggree.site';
export const SITE_NAME = '동그리';
// 홈 검색 제목. index.html의 <title>·og:title과 같게 유지한다(네이버·카카오는 원본 HTML만 읽음).
export const HOME_TITLE = '동국대 졸업판정 서비스 - 졸업 요건 길잡이 | 동그리';
// index.html의 기본 설명과 같은 문구. 화면별 설명이 없으면 이 문구를 쓴다.
export const DEFAULT_DESCRIPTION =
  '동국대 졸업 판정 서비스 동그리. nDRIMS(엔드림스) 취득교과목 영역별 분류표 PDF 한 장으로 부족한 학점과 졸업 요건을 바로 확인하세요.';

// 동아리 쇼핑 목록과 정보가 아직 없는 동아리 주소의 기본 설명.
export const CLUBS_DESCRIPTION =
  '동국대 중앙동아리·학과 소모임·연합 동아리를 한곳에 모았어요. 분야와 모집 상태로 찾아보고 모집 중인 동아리에 바로 지원해 보세요.';
// 동아리 쇼핑 목록 검색 제목의 뒷부분.
export const CLUB_TITLE_TAGLINE = '안전한 동국대 동아리 쇼핑은 동그리에서';

// 동글맵 화면과 정보가 아직 없는 장소 주소의 기본 설명.
export const MAP_DESCRIPTION =
  '동국대 학생들이 직접 등록하고 리뷰한 충무로·동국대 주변 맛집, 카페, 술집, 카공 장소를 지도에서 찾아보세요. 내돈내산 로컬맛집 찾기.';

export type TJsonLd = Record<string, unknown>;
// 화면이 데이터를 받아 정하는 검색 정보(동글맵 장소명·동아리명 등). 주소가 같을 때만 기본값을 덮는다.
export type TPageMetaOverride = {
  title?: string;
  description?: string;
  indexable?: boolean; // false면 없는 장소처럼 검색 제외
  jsonLd?: TJsonLd[];
};

export type TSeoPage = {
  name?: string;
  tagline?: string;
  keywords?: string[];

  title?: string; // 없으면 PAGE_NAMES 기반 기본 제목(`화면명 | 동그리`)
  description?: string; // 없으면 DEFAULT_DESCRIPTION
  jsonLd?: TJsonLd[];
};

const PUBLISHER = { '@type': 'Organization', 'name': SITE_NAME, 'url': SITE_URL };

// 검색 결과의 사이트 이름·로고 후보. 홈에만 둔다.
const WEBSITE_JSON_LD: TJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  'name': SITE_NAME,
  'alternateName': 'donggree',
  'url': `${SITE_URL}/`,
  'inLanguage': 'ko',
};
const ORGANIZATION_JSON_LD: TJsonLd = {
  '@context': 'https://schema.org',
  ...PUBLISHER,
  'logo': `${SITE_URL}/logo.png`,
};

const FENCE_JSON_LD: TJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  'name': '울타리치기',
  'alternateName': ['슬리더링크', 'Slitherlink', '울타리치기 게임', '유배지 게임'],
  'url': `${SITE_URL}/slitherlink`,
  'applicationCategory': 'GameApplication',
  'genre': '논리 퍼즐',
  'operatingSystem': 'Web',
  'inLanguage': 'ko',
  'isAccessibleForFree': true,
  'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'KRW' },
  'description':
    '점을 이어 하나의 울타리 고리를 만드는 슬리더링크 퍼즐. 데블스플랜 유배지 게임에 나온 규칙을 동그리가 무료 웹 게임으로 만들었어요.',
  'publisher': PUBLISHER,
};

export const SEO_PAGES: Record<string, TSeoPage> = {
  '/': {
    title: HOME_TITLE,
    jsonLd: [WEBSITE_JSON_LD, ORGANIZATION_JSON_LD],
  },
  '/games': {
    title: '동국대 미니 게임 - 무료 일일 퍼즐·추리 게임 | 동그리',
    description:
      '동그리가 만든 동국대 미니 게임. 매일 한 문제 추리 게임 정각원의 비밀과 데블스플랜 유배지 게임 규칙의 퍼즐 울타리치기를 무료로 즐겨 보세요.',
  },
  '/slitherlink': {
    title: '울타리치기 게임·슬리더링크 - 무료 퍼즐 게임 | 동그리',
    description:
      '데블스플랜에 나온 유배지 게임(슬리더링크). 무한 랜덤 판을 동그리에서 무료로 즐겨 보세요. 점을 이어 숫자만큼 선을 둘러 울타리를 완성해요.',
    jsonLd: [FENCE_JSON_LD],
  },
  '/mystery': {
    title: '정각원의 비밀 - 무료 일일 추리 게임 | 동그리',
    description:
      '매일 한 문제, 연등을 가져간 범인을 찾는 일일 추리 게임 정각원의 비밀. 단서를 모아 열 번 안에 범인을 맞히고 결과를 공유해 보세요.',
  },
  '/faq': {
    title: '자주 묻는 질문 - 동국대 졸업판정 서비스 | 동그리',
    description:
      '동그리 FAQ. 동국대 졸업 요건 확인, MSC, 학문기초, 학업이수가이드, 외국어패스, 졸업 판정 리포트 보는 법을 모았어요.',
  },
  // 동글맵은 비로그인에게도 공개한다. 장소별 주소는 PLACE_PAGE_PATH로 따로 다룬다.
  '/map': {
    title: '동글맵 - 동국대 주변 맛집 지도·충무로 맛집 | 동그리',
    description: MAP_DESCRIPTION,
  },
  // 동아리 쇼핑은 비로그인에게도 공개한다. 동아리별 주소는 CLUB_PAGE_PATH로 따로 다룬다.
  '/clubs': {
    title: `동아리 쇼핑 - ${CLUB_TITLE_TAGLINE} | 동그리`,
    description: CLUBS_DESCRIPTION,
  },
};

// 검색 결과와 공유 미리보기에는 사용자가 입력한 목표나 사진을 넣지 않는다.
const seasonalLabels = {
  '/awards': { name: '2026 올해의 어워즈', tagline: '내가 고른 여섯 장으로 여는 연말 시상식' },
  '/mandalart': { name: '2027 나의 만다라트', tagline: '여덟 가지 목표로 그려보는 나의 새해' },
};
export function getSeasonalTitle(path: string) {
  if (path !== '/awards' && path !== '/mandalart') return;
  const { name, tagline } = seasonalLabels[path];
  return name + ' - ' + tagline + ' | ' + SITE_NAME;
}

function seasonalPage(
  path: keyof typeof seasonalLabels,
  description: string,
  keywords: string[],
  category: string,
): TSeoPage {
  const title = getSeasonalTitle(path);
  const { name, tagline } = seasonalLabels[path];
  return {
    title,
    name,
    tagline,
    description,
    keywords,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name,
        description,
        keywords,
        'url': SITE_URL + path,
        'applicationCategory': category,
        'operatingSystem': 'Web',
        'inLanguage': 'ko',
        'isAccessibleForFree': true,
        'publisher': PUBLISHER,
      },
    ],
  };
}

export function getPublicPages(flags: ReturnType<typeof seasonalFeatures>): Record<string, TSeoPage> {
  const pages = { ...SEO_PAGES };
  if (flags.AWARDS)
    pages['/awards'] = seasonalPage(
      '/awards',
      '사진 여섯 장으로 2026년 연말 결산을 해보세요. 올해의 음식, 여행, 노래 등 시상 부문을 골라 시상식 포스터를 만들고 공유해요.',
      ['2026 올해의 어워즈', '연말 결산', '사진으로 한 해 돌아보기', '연말 시상식', '인스타 스토리 템플릿'],
      'MultimediaApplication',
    );
  if (flags.MANDALART)
    pages['/mandalart'] = seasonalPage(
      '/mandalart',
      '2027년 새해 목표 8개와 실천 64개를 9×9 만다라트 계획표에 담아 보세요. 이미지로 저장하고 마이페이지에서 달성률을 확인해요.',
      ['2027 만다라트', '만다라트 계획표 만들기', '새해 목표', '신년 계획', '만다라트 양식', '목표 달성률'],
      'ProductivityApplication',
    );
  return pages;
}

// 미출시 화면과 회원 전용 주소는 사이트맵에서 제외한다.
export function buildSitemap(flags: ReturnType<typeof seasonalFeatures>) {
  const links = Object.keys(getPublicPages(flags)).map((path) => '  <url><loc>' + SITE_URL + path + '</loc></url>');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...links,
    '</urlset>',
    '',
  ].join('\n');
}

// 화면 전환 때 지우고 다시 넣는 head 요소 표시. 첫 HTML(workers/seo-meta)이 넣은 canonical·robots·JSON-LD에도 붙여 중복을 막는다.
export const SEO_MANAGED_ATTRIBUTE = 'data-seo-managed';

export const getCanonicalUrl = (path: string) => `${SITE_URL}${path}`;

// 동글맵 장소별 주소(/map/places/{id}). 장소 목록 sitemap은 서버(/api/sitemap/places.xml)가 만든다.
export const PLACE_PAGE_PATH = /^\/map\/places\/([1-9]\d{0,17})$/;
export const getPlacePagePath = (placeId: number) => `/map/places/${placeId}`;

// 동아리별 주소(/clubs/{id}). 동아리 목록 sitemap은 서버(/api/sitemap/clubs.xml)가 만든다.
// 숫자 주소만 동아리로 본다(/clubs/register 등 쓰기 화면은 해당 없음).
export const CLUB_PAGE_PATH = /^\/clubs\/([1-9]\d{0,17})$/;
export const getClubPagePath = (clubId: number) => `/clubs/${clubId}`;
