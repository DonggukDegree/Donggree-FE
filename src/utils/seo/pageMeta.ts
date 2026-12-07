/** [공통 > SEO] 주소별 검색 정보 계산과 head 반영 */
import {
  CLUB_PAGE_PATH,
  CLUBS_DESCRIPTION,
  DEFAULT_DESCRIPTION,
  getCanonicalUrl,
  MAP_DESCRIPTION,
  PLACE_PAGE_PATH,
  SEO_PAGES,
  type TJsonLd,
} from '@/constants/seo';

export type TResolvedPageMeta = {
  title: string | null; // null이면 기존 제목(PAGE_NAMES 기반)을 그대로 둔다.
  description: string;
  indexable: boolean;
  canonical: string | null;
  jsonLd: string[];
};

// 화면이 데이터를 받아 정하는 검색 정보(동글맵 장소명·동아리명 등). 주소가 같을 때만 기본값을 덮는다.
export type TPageMetaOverride = {
  title?: string;
  description?: string;
  indexable?: boolean; // false면 없는 장소처럼 검색 제외
  jsonLd?: TJsonLd[];
};
let override: { pathname: string; meta: TPageMetaOverride } | null = null;

/** 현재 주소의 검색 정보를 화면 데이터로 덮는다. 돌려준 함수로 해제한다(다른 화면 값은 지우지 않음). */
export const setPageMetaOverride = (pathname: string, meta: TPageMetaOverride) => {
  const entry = { pathname, meta };
  override = entry;
  return () => {
    if (override === entry) override = null;
  };
};

const NOT_INDEXED = (description: string): TResolvedPageMeta => ({
  title: null,
  description,
  indexable: false,
  canonical: null,
  jsonLd: [],
});

// 대표 주소는 접속한 주소(www·http)가 아니라 항상 SITE_URL 기준이다.
export const resolvePageMeta = (pathname: string): TResolvedPageMeta => {
  const page = Object.hasOwn(SEO_PAGES, pathname)
    ? SEO_PAGES[pathname]
    : PLACE_PAGE_PATH.test(pathname)
      ? { description: MAP_DESCRIPTION }
      : CLUB_PAGE_PATH.test(pathname)
        ? { description: CLUBS_DESCRIPTION }
        : undefined;
  if (!page) return NOT_INDEXED(DEFAULT_DESCRIPTION);
  const extra = override?.pathname === pathname ? override.meta : undefined;
  if (extra?.indexable === false) return NOT_INDEXED(extra.description ?? page.description ?? DEFAULT_DESCRIPTION);
  return {
    title: extra?.title ?? page.title ?? null,
    description: extra?.description ?? page.description ?? DEFAULT_DESCRIPTION,
    indexable: true,
    canonical: getCanonicalUrl(pathname),
    jsonLd: (extra?.jsonLd ?? page.jsonLd ?? []).map((data) => JSON.stringify(data)),
  };
};

const MANAGED = 'data-seo-managed';

const setMeta = (name: string, content: string) => {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.name = name;
    document.head.appendChild(element);
  }
  element.content = content;
};

const clearManaged = () => {
  document.head.querySelectorAll(`[${MANAGED}]`).forEach((element) => element.remove());
};

/** 화면 진입 시 head를 갱신하고, 떠날 때 이 화면이 넣은 요소를 지우는 정리 함수를 돌려준다. */
export const applyPageMeta = (pathname: string) => {
  const meta = resolvePageMeta(pathname);
  clearManaged();
  if (meta.title) document.title = meta.title;
  setMeta('description', meta.description);
  // 공개 화면 목록 밖(로그인·404·회원 전용)은 검색에서 뺀다. 원본 HTML에는 noindex를 두지 않는다.
  if (!meta.indexable) {
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    robots.setAttribute(MANAGED, '');
    document.head.appendChild(robots);
  }
  if (meta.canonical) {
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = meta.canonical;
    canonical.setAttribute(MANAGED, '');
    document.head.appendChild(canonical);
  }
  meta.jsonLd.forEach((json) => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = json;
    script.setAttribute(MANAGED, '');
    document.head.appendChild(script);
  });
  return clearManaged;
};
