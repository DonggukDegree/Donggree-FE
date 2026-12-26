/**
 * [공통 > SEO] 공개 화면의 첫 HTML에 화면별 제목·설명·canonical(장소·동아리는 본문까지)을 넣는 Cloudflare Worker
 * 홈서버(Caddy)는 그대로 두고, Cloudflare 앞단에서 공개 화면(SEO_PAGES)·/map/places/{id}·/clubs/{id} 응답만 고쳐 쓴다.
 * 넣을 값은 FE와 같은 src/utils/seo/initialHtml로 만든다. 공개 화면은 API 없이 상수로, 장소·동아리는 정보 API로 만들고
 * 정보 API가 실패·지연되면 원본 HTML을 그대로 보낸다. FE 문구를 바꾸면 이 Worker도 다시 배포해야 첫 HTML에 반영된다.
 * 정보 API는 쿠키 없이 비회원으로 부른다(운영진 정보 등 로그인 전용 값이 HTML에 섞이지 않게).
 */
import { seasonalFeatures } from '@/constants/seasonalFeatures';
import { getPublicPages } from '@/constants/seo';
import type { TClubDetail } from '@/types/club/TClub';
import type { TPlaceDetail } from '@/types/place/TPlace';
import {
  buildClubInitialHtml,
  buildNotFoundInitialHtml,
  buildPlaceInitialHtml,
  buildStaticPageInitialHtml,
  matchSeoTarget,
  type TDetailTarget,
  type TInitialHtml,
} from '@/utils/seo/initialHtml';

type TEnv = {
  // 로컬 확인용 원본 주소(예: https://donggree.site). 운영에서는 비워 두고 요청 주소의 원본을 쓴다.
  ORIGIN_URL?: string;
  VITE_FEATURE_AWARDS?: string;
  VITE_FEATURE_MANDALART?: string;
};

const API_TIMEOUT_MS = 1_500;
// 정보 응답 보관 시간(초). 수정·숨김이 첫 HTML에 늦게 반영될 수 있는 최대 시간이다.
const CACHE_SECONDS = { found: 600, notFound: 60 } as const;
// 실제 주소와 겹치지 않는 캐시 키 경로. Worker 안의 Cache API에서만 쓴다.
const CACHE_KEY_PREFIX = '/__seo-meta';
const CONDITIONAL_HEADERS = ['if-none-match', 'if-modified-since'];

type TApiBody = { isSuccess?: boolean; result?: unknown };

const fetchDetail = async (target: TDetailTarget, origin: string, ctx: ExecutionContext) => {
  const cache = caches.default;
  const cacheKey = new Request(`${origin}${CACHE_KEY_PREFIX}${target.apiPath}`);
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const response = await fetch(`${origin}${target.apiPath}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (!response.ok && response.status !== 404) return response;
  const stored = new Response(response.body, response);
  stored.headers.delete('Set-Cookie');
  stored.headers.set('Cache-Control', `max-age=${response.ok ? CACHE_SECONDS.found : CACHE_SECONDS.notFound}`);
  ctx.waitUntil(cache.put(cacheKey, stored.clone()));
  return stored;
};

const loadDetailInitialHtml = async (target: TDetailTarget, origin: string, ctx: ExecutionContext) => {
  try {
    const response = await fetchDetail(target, origin, ctx);
    if (response.status === 404) return buildNotFoundInitialHtml(target);
    if (!response.ok) return null;
    const body = await response.json<TApiBody>();
    if (!body.isSuccess || !body.result) return null;
    return target.kind === 'place'
      ? buildPlaceInitialHtml(body.result as TPlaceDetail)
      : buildClubInitialHtml(body.result as TClubDetail);
  } catch {
    return null; // 시간 초과·응답 형식 오류는 원본 HTML로 둔다.
  }
};

const setContent = (content: string): HTMLRewriterElementContentHandlers => ({
  element: (element) => {
    element.setAttribute('content', content);
  },
});
const removeElement: HTMLRewriterElementContentHandlers = {
  element: (element) => {
    element.remove();
  },
};

const rewrite = (response: Response, html: TInitialHtml) => {
  const rewriter = new HTMLRewriter()
    .on('meta[name="description"]', setContent(html.description))
    .on('meta[property="og:description"]', setContent(html.description))
    .on('head', {
      element: (element) => {
        element.append(html.headHtml, { html: true });
      },
    });
  const { title, ogImage, bodyHtml } = html;
  if (title) {
    rewriter
      .on('title', {
        element: (element) => {
          element.setInnerContent(title);
        },
      })
      .on('meta[property="og:title"]', setContent(title));
  }
  // 동아리 대표 사진은 홈 캡처와 크기가 달라 크기·설명 태그를 뺀다.
  if (ogImage) {
    rewriter
      .on('meta[property="og:image"]', setContent(ogImage))
      .on('meta[property="og:image:width"]', removeElement)
      .on('meta[property="og:image:height"]', removeElement)
      .on('meta[property="og:image:alt"]', removeElement);
  }
  if (bodyHtml) {
    rewriter.on('template#home-shell', removeElement).on('div#root', {
      element: (element) => {
        element.setInnerContent(bodyHtml, { html: true });
      },
    });
  }

  const rewritten = rewriter.transform(response);
  const headers = new Headers(rewritten.headers);
  // 고쳐 쓴 문서는 원본과 내용이 달라 원본 검증값을 쓰지 않는다.
  ['content-length', 'etag', 'last-modified'].forEach((name) => headers.delete(name));
  headers.set('Cache-Control', 'no-cache');
  headers.set('X-Donggree-Seo', 'rewritten');
  return new Response(rewritten.body, { status: rewritten.status, statusText: rewritten.statusText, headers });
};

export default {
  async fetch(request: Request, env: TEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    // 정규식 없이 URL로 원본 주소(프로토콜·호스트)만 뽑는다.
    const origin = env.ORIGIN_URL ? new URL(env.ORIGIN_URL).origin : url.origin;
    const pages = getPublicPages(seasonalFeatures(env.VITE_FEATURE_AWARDS, env.VITE_FEATURE_MANDALART));
    const target = request.method === 'GET' ? matchSeoTarget(url.pathname, pages) : null;
    const htmlRequest = new Request(`${origin}${url.pathname}${url.search}`, request);
    if (!target) return fetch(htmlRequest);

    // 원본이 304를 돌려주면 고쳐 쓸 본문이 없으므로 조건부 요청 헤더를 뺀다.
    CONDITIONAL_HEADERS.forEach((name) => htmlRequest.headers.delete(name));
    const [response, html] = await Promise.all([
      fetch(htmlRequest),
      target.kind === 'page'
        ? buildStaticPageInitialHtml(target.path, pages)
        : loadDetailInitialHtml(target, origin, ctx),
    ]);
    const isHtml = response.headers.get('Content-Type')?.includes('text/html') ?? false;
    if (!html || response.status !== 200 || !isHtml) return response;
    return rewrite(response, html);
  },
} satisfies ExportedHandler<TEnv>;
