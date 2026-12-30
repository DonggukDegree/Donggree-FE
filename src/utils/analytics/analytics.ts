/** [공통 > 분석] 환경·권한·URL·개인정보를 검사하는 유일한 GA 발송 경로 */
import {
  BACKEND_ERROR_CODE_PATTERN,
  DEPARTMENT_CHANGE_TYPES,
  ERROR_SOURCES,
  EVENT_NAMES,
  FRONTEND_ERROR_CODES,
  HOME_CARDS,
  NAV_AREAS,
  NAV_TARGETS,
  PAGE_NAMES,
  PDF_CHECK_STAGES,
  PDF_INVALID_REASONS,
  PLACE_OPEN_SOURCES,
  PLACE_SHEET_METHODS,
  PLACE_SHEET_STAGES,
  REPORT_BLOCK_REASONS,
  ROADMAP_ADD_METHODS,
  type TAnalyticsEvent,
} from '@/constants/analytics';
import { AWARD_GROUPS } from '@/constants/awards';
import { CLUB_AFFILIATIONS, CLUB_FIELDS, CLUB_RECRUITMENT_STATUSES, CLUB_SORTS } from '@/constants/club';
import { fontKeys, themeKeys } from '@/constants/mandalart';
import { NOTIFICATION_TOPICS } from '@/constants/notification';
import {
  PLACE_CATEGORIES,
  PLACE_REPORT_REASONS,
  PLACE_SUB_CATEGORY_LABELS,
  PLACE_TAGS,
  REVIEW_REPORT_REASONS,
} from '@/constants/place';
import { getSeasonalTitle } from '@/constants/seo';
import { COURSE_TYPES, type TCourseType } from '@/types/course';
import { awardJourney, clearAwardJourney } from '@/utils/analytics/awardJourney';
import { recordServiceUse } from '@/utils/analytics/serviceSession';
import { invitationSource } from '@/utils/share/campaign';

const GA_ID = import.meta.env.VITE_GA_ID;
// member_type: 비로그인(guest)·학생 인증 전 회원(member)·학생 인증 회원(student)·승인 교직원(staff)·
// 승인 대기 교직원(staff_pending)·외부인(external). 회원 ID 없이 유형만 보낸다.
const ANALYTICS_MEMBER_TYPES = ['guest', 'member', 'student', 'staff', 'staff_pending', 'external'] as const;
export type TAnalyticsMemberType = (typeof ANALYTICS_MEMBER_TYPES)[number];
// 온보딩 완료 이벤트에서 회원이 고른 유형.
const ONBOARDING_MEMBER_TYPES = ['student', 'staff', 'external'];
type TProperties = {
  department: string | null;
  college_name: string | null;
  admission_year: string | null;
  member_type: TAnalyticsMemberType | null;
};
type TPendingEvent = { name: TAnalyticsEvent; params: Record<string, unknown> };
const emptyProperties = (): TProperties => ({
  department: null,
  college_name: null,
  admission_year: null,
  member_type: null,
});
let properties = emptyProperties();
let userId: number | null = null;
let identity: 'pending' | 'allowed' | 'excluded' = 'pending';
let consent = true; // 현재 동의 UI는 없다. 향후 철회 연동 시 false로 전환한다.
let initialized = false;
let guarded = false;
let internalTestSession = false;
let callbackSanitized = false;
let pending: (TPendingEvent | (() => void))[] = [];
let visitKey = '';
let visitId = '';
let previousWasAwards = false;
// 같은 문서 안에서 이동하면 document.referrer는 바뀌지 않는다. 허용된 방문 경로만 메모리에 둔다.
let currentVisitPath = '';
let seasonalReferrer = '';
function clearVisitPaths() {
  currentVisitPath = '';
  seasonalReferrer = '';
}
let identityGeneration = 0;
let once = new Set<string>();

const enabledEnvironment = () =>
  Boolean(GA_ID) &&
  import.meta.env.PROD &&
  import.meta.env.MODE === 'production' &&
  typeof window !== 'undefined' &&
  !internalTestSession &&
  window.location.protocol === 'https:' &&
  ['donggree.site', 'www.donggree.site'].includes(window.location.hostname);
function recordVisitPath(path: string) {
  if (!consent || identity === 'excluded' || !enabledEnvironment() || path !== window.location.pathname) {
    clearVisitPaths();
    return;
  }
  const seasonal = getSeasonalTitle(path) || getSeasonalTitle(currentVisitPath);
  seasonalReferrer = seasonal && currentVisitPath ? window.location.origin + currentVisitPath : '';
  currentVisitPath = path;
}
export const isExcludedPath = (path: string) => path === '/admin' || path.startsWith('/admin/');
// 동적 주소(동글맵 장소·동아리)는 PAGE_NAMES의 대표 키로 바꿔 화면 이름을 찾는다. 등록되지 않은 주소는 null.
const PLACE_PAGE_PATH = /^\/map\/places\/[1-9]\d{0,17}$/;
const CLUB_PAGE_PATH = /^\/clubs\/[1-9]\d{0,17}$/;
export const getPageKey = (path: string) => {
  if (Object.hasOwn(PAGE_NAMES, path)) return path;
  if (PLACE_PAGE_PATH.test(path)) return '/map/places/:placeId';
  if (CLUB_PAGE_PATH.test(path)) return '/clubs/:clubId';
  return null;
};
const pageName = (path: string) => {
  const key = getPageKey(path);
  return key ? PAGE_NAMES[key] : undefined;
};
const safeLocation = () => {
  const { pathname, search, hash } = window.location;
  return (
    Boolean(pageName(pathname)) &&
    !isExcludedPath(pathname) &&
    (pathname !== '/login/callback' || (callbackSanitized && !search && !hash))
  );
};
const canSend = () => enabledEnvironment() && consent && identity === 'allowed' && safeLocation();
const disable = (value: boolean) => {
  if (GA_ID && typeof window !== 'undefined') window[`ga-disable-${GA_ID}`] = value;
};
const command = (...args: unknown[]) => {
  try {
    window.gtag?.(...args);
  } catch {
    /* 분석 차단은 서비스 이용을 중단시키지 않는다. */
  }
};
export const createAttemptId = () => {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
};
// 외부 유입을 캠페인 단위로 볼 수 있게 utm 값만 남긴다. 그 밖의 쿼리(로그인 토큰 등)는 보내지 않는다.
const CAMPAIGN_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
const campaignQuery = () => {
  const kept = new URLSearchParams();
  const current = new URLSearchParams(window.location.search);
  for (const key of CAMPAIGN_KEYS) {
    const value = current.get(key);
    if (value && value.length <= 100 && !/[@<>\r\n]/.test(value)) kept.set(key, value);
  }
  const query = kept.toString();
  return query ? `?${query}` : '';
};
// 페이지 이름은 집계용 짧은 이름을 유지하고 공개된 시즌 화면의 제목은 첫 HTML과 맞춘다.
const pageTitle = (path: string) => {
  const name = pageName(path);
  return name ? (getSeasonalTitle(path) ?? name + ' | 동그리') : '페이지를 찾을 수 없음 | 동그리';
};
const pageParams = (path = window.location.pathname) => ({
  page_path: path,
  page_location: `${window.location.origin}${path}${path === window.location.pathname ? campaignQuery() : ''}`,
  page_title: pageTitle(path),
  page_name_ko: pageName(path) ?? '페이지를 찾을 수 없음',
});

// 운영 점검을 시작한 탭만 제외한다. 새로고침과 카카오 로그인 왕복에서 상태를 유지한다.
const prepareInternalTestSession = () => {
  const url = new URL(window.location.href);
  const key = 'internal_test';
  const mode = url.searchParams.get(key);
  if (mode === '1') internalTestSession = true;
  try {
    if (mode === '1') window.sessionStorage.setItem(key, '1');
    else internalTestSession = window.sessionStorage.getItem(key) === '1';
    if (mode === '1') {
      url.searchParams.delete(key);
      window.history.replaceState(window.history.state, '', url);
    }
  } catch {
    // 저장소가 차단돼도 현재 문서에서 시작한 점검은 계속 제외한다.
  }
};

/** 초기 준비만 수행한다. 권한 확인 전에는 외부 스크립트도 로드하지 않는다. */
export const initGA = () => {
  disable(true);
  if (guarded || typeof window === 'undefined') return;
  guarded = true;
  prepareInternalTestSession();
  document.title = pageParams().page_title;
  // 실제 주소 변경 전에 차단한다. 허용은 전역 동기화 이후에만 한다.
  for (const method of ['pushState', 'replaceState'] as const) {
    const original = window.history[method].bind(window.history);
    window.history[method] = (...args: Parameters<History[typeof method]>) => {
      disable(true);
      return original(args[0], args[1], args[2]);
    };
  }
  window.addEventListener('popstate', () => disable(true), { capture: true });
};
function safeReferrer() {
  if (seasonalReferrer && currentVisitPath === window.location.pathname) return seasonalReferrer;
  try {
    const url = new URL(document.referrer);
    return url.origin === window.location.origin && pageName(url.pathname)
      ? `${url.origin}${url.pathname}`
      : url.origin;
  } catch {
    return '';
  }
}
const configure = () => {
  command('set', 'user_properties', properties);
  command('config', GA_ID, {
    send_page_view: false,
    user_id: userId === null ? null : String(userId),
    ...pageParams(),
    page_referrer: safeReferrer(),
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
};
const activate = () => {
  if (!canSend()) {
    disable(true);
    return false;
  }
  disable(false);
  if (!initialized) {
    initialized = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // Google 태그의 표준 arguments 형식을 유지한다.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
    command('js', new Date());
    configure();
    try {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
      script.referrerPolicy = 'origin';
      document.head.appendChild(script);
    } catch {
      disable(true);
      return false;
    }
  } else configure();
  const waiting = pending;
  pending = [];
  waiting.forEach((item) => (typeof item === 'function' ? item() : sendEvent(item)));
  return true;
};
/** 계정이 달라지는 순간 호출한다. 이전 계정의 미발송 기록과 속성은 폐기한다. */
export const resetAnalyticsIdentity = (dropPending = true) => {
  disable(true);
  identityGeneration += 1;
  identity = 'pending';
  properties = emptyProperties();
  userId = null;
  if (dropPending) {
    clearVisitPaths();
    previousWasAwards = false;
    if (PAGE_NAMES['/awards']) clearAwardJourney();
    pending = [];
    once = new Set();
  }
  if (initialized) {
    command('set', 'user_properties', properties);
    command('config', GA_ID, { user_id: null, send_page_view: false });
  }
};
const cohortName = (value: string | null | undefined) =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= 100 && !/[@<>\r\n]|https?:|\d{6,}/.test(value)
    ? value.trim()
    : null;
// 운영자 기기: 관리자로 한 번 로그인한 기기는 로그아웃·일반 계정 상태에서도 통계에서 뺀다(운영자 테스트 접속이 지표를 부풀리지 않게).
// 관리자 로그인 없이 표시하려면 주소 뒤에 ?donggree_analytics=operator, 해제는 ?donggree_analytics=reset 으로 한 번 연다.
const OPERATOR_DEVICE_KEY = 'donggree.analytics.operatorDevice';
const OPERATOR_PARAM = 'donggree_analytics';
let operatorParamChecked = false;
const storage = () => {
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
};
export const markOperatorDevice = () => {
  try {
    storage()?.setItem(OPERATOR_DEVICE_KEY, '1');
  } catch {
    /* 저장소를 못 쓰면 이번 방문만 관리자 제외로 처리된다. */
  }
};
const applyOperatorParam = () => {
  if (operatorParamChecked) return;
  operatorParamChecked = true;
  try {
    const value = new URLSearchParams(window.location.search).get(OPERATOR_PARAM);
    if (value === 'operator') markOperatorDevice();
    if (value === 'reset') storage()?.removeItem(OPERATOR_DEVICE_KEY);
  } catch {
    /* 주소·저장소 접근 실패는 일반 방문으로 둔다. */
  }
};
export const isOperatorDevice = () => {
  applyOperatorParam();
  try {
    return storage()?.getItem(OPERATOR_DEVICE_KEY) === '1';
  } catch {
    return false;
  }
};
export const syncAnalyticsIdentity = (
  state: 'pending' | 'allowed' | 'excluded',
  memberId: number | null,
  values: Partial<TProperties> = {},
) => {
  if (isOperatorDevice()) state = 'excluded';
  identity = state;
  userId = state === 'allowed' ? memberId : null;
  properties = {
    department: cohortName(values.department),
    college_name: cohortName(values.college_name),
    admission_year:
      values.admission_year && /^(19|20)\d{2}$/.test(values.admission_year) ? values.admission_year : null,
    member_type: values.member_type && ANALYTICS_MEMBER_TYPES.includes(values.member_type) ? values.member_type : null,
  };
  if (state === 'excluded') {
    pending = [];
    clearVisitPaths();
    previousWasAwards = false;
    if (PAGE_NAMES['/awards']) clearAwardJourney();
  }
  activate();
};
export const setAnalyticsConsent = (allowed: boolean) => {
  consent = allowed;
  if (!allowed) {
    clearVisitPaths();
    previousWasAwards = false;
    if (PAGE_NAMES['/awards']) clearAwardJourney();
    pending = [];
    disable(true);
  } else activate();
};
export const markCallbackSanitized = () => {
  callbackSanitized = true;
};
const sanitizeParams = (name: TAnalyticsEvent, params: Record<string, unknown>) => {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params)) {
    if (name.startsWith('mandalart_') && typeof value === 'string') {
      if (key === 'theme' && themeKeys.includes(value)) result.content_id = value;
      if (key === 'font' && fontKeys.includes(value)) result.content_type = value;
    }
    if (
      (name === 'awards_share_visit' || name === 'mandalart_share_visit') &&
      key === 'method' &&
      (value === 'sns' || value === 'link')
    )
      result.method = value;
    // 칩과 분류는 화면의 고정 목록에서만 가져온다. 사진, 파일명, 임의 문구는 허용하지 않는다.
    if (key === 'award_chip' && name.startsWith('awards_') && typeof value === 'string') {
      const group = AWARD_GROUPS.find(({ items }) => items.includes(value));
      if (group) {
        result.content_id = value;
        result.content_type = group.label;
      }
    }
    if (
      key === 'method' &&
      name.startsWith('awards_share_') &&
      (value === 'sns' || value === 'link' || value === 'instagram' || value === 'twitter' || value === 'more')
    )
      result.method = value;
    if (key === 'method' && name === 'awards_chip_used' && (value === 'default' || value === 'custom'))
      result.method = value;
    if (key === 'mystery_round' && typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10)
      result[key] = value;
    if (key === 'mystery_won' && typeof value === 'boolean') result[key] = value;
    if (key === 'fence_size' && [5, 7, 10].includes(Number(value))) result[key] = Number(value);
    if (key === 'fence_seconds' && typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 86400)
      result[key] = value;
    if (key === 'fence_hints' && typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 3)
      result[key] = value;
    if (key === 'fence_member' && typeof value === 'boolean') result[key] = value;
    if (key === 'fence_sound_on' && typeof value === 'boolean') result[key] = value;
    if (key === 'mystery_sound_on' && typeof value === 'boolean') result[key] = value;
    if (key === 'fence_progress' && typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100)
      result[key] = value;
    if (key === 'fence_reason' && ['new_game', 'size_change', 'exit'].includes(String(value))) result[key] = value;
    if (key === 'fence_from' && ['toolbar', 'size', 'result'].includes(String(value))) result[key] = value;
    if (key === 'game_name' && ['mystery', 'fence'].includes(String(value))) result[key] = value;
    if (key === 'mystery_category' && ['DEPARTMENT', 'BUILDING', 'METHOD'].includes(String(value))) result[key] = value;
    if (
      ['credit_gap', 'achievement_rate', 'course_count'].includes(key) &&
      typeof value === 'number' &&
      Number.isFinite(value)
    )
      result[key] = value;
    if (key === 'grade_review_count' && typeof value === 'number' && Number.isInteger(value) && value >= 0)
      result[key] = value;
    if (key === 'nav_target' && NAV_TARGETS.some((target) => target === value)) result[key] = value;
    // 로드맵은 담은 방법과 학점 수만 보내고 과목명, 학수번호, 학기는 보내지 않는다.
    if (key === 'roadmap_add_method' && ROADMAP_ADD_METHODS.some((method) => method === value)) result[key] = value;
    if (key === 'roadmap_credits' && typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 300)
      result[key] = value;
    if (key === 'department_change_type' && DEPARTMENT_CHANGE_TYPES.some((type) => type === value)) result[key] = value;
    if (key === 'nav_area' && NAV_AREAS.some((area) => area === value)) result[key] = value;
    if (key === 'home_card' && HOME_CARDS.some((card) => card === value)) result[key] = value;
    if (key === 'escalator' && ['CHUNGMURO_1', 'DONGGUK_6'].includes(String(value))) result[key] = value;
    if (key === 'escalator_stopped' && typeof value === 'boolean') result[key] = value;
    // 알림은 종류 이름과 켜고 끈 값만 보내고 알림 문구는 보내지 않는다.
    if (key === 'notification_topic' && ['all', ...NOTIFICATION_TOPICS].includes(String(value))) result[key] = value;
    if (key === 'notification_on' && typeof value === 'boolean') result[key] = value;
    if (key === 'notification_from' && ['push', 'list'].includes(String(value))) result[key] = value;
    // 홈 화면에 추가: 안내를 연 곳과 버튼으로 바로 추가할 수 있는 브라우저였는지만 보낸다.
    if (key === 'install_trigger' && ['home', 'my_page', 'notification'].includes(String(value))) result[key] = value;
    if (key === 'install_ready' && typeof value === 'boolean') result[key] = value;
    if (key === 'theme_mode' && ['system', 'light', 'dark'].includes(String(value))) result[key] = value;
    if (key === 'placement' && ['hero', 'bottom'].includes(String(value))) result[key] = value;
    if (key === 'notice_reason' && ['credit_gap', 'grade_review', 'both'].includes(String(value))) result[key] = value;
    if (['credit_gap_ok', 'graduated'].includes(key) && typeof value === 'boolean') result[key] = value;
    if (
      key === 'method' &&
      (value === 'kakao' || value === 'google' || value === 'naver') &&
      (name.startsWith('login_') || name.startsWith('social_'))
    ) {
      result.method = value;
      result.content_type = value;
    }
    if (key === 'method' && value === 'kakao') result.method = value;
    if (key === 'login_from' && ['fence', 'mystery', 'map', 'clubs', 'mandalart'].includes(String(value)))
      result[key] = value;
    // 비회원 로그인 유도: 띄운 계기(장소·동아리 선택, 찜, 체류 시간, 쓰기 시도)와 화면 종류(지도·장소 주소·동아리 쇼핑)만 보낸다.
    if (key === 'trigger' && ['place_click', 'club_click', 'favorite', 'timer', 'write'].includes(String(value)))
      result[key] = value;
    if (key === 'page' && ['map', 'map_place', 'clubs', 'club_page'].includes(String(value))) result[key] = value;
    if (key === 'login_new_member' && typeof value === 'boolean') result[key] = value;
    if (key === 'member_type' && ONBOARDING_MEMBER_TYPES.includes(String(value))) result[key] = value;
    if (key === 'attempt_id' && typeof value === 'string' && /^[a-z0-9-]{12,64}$/i.test(value)) result[key] = value;
    if (key === 'error_source' && ERROR_SOURCES.includes(value as (typeof ERROR_SOURCES)[number])) result[key] = value;
    // 성적표 파일 검증 차단 단계·이유와 리포트 판정 불가 사유는 정해진 코드만 보낸다.
    if (key === 'pdf_check_stage' && PDF_CHECK_STAGES.some((stage) => stage === value)) result[key] = value;
    if (key === 'pdf_invalid_reason' && PDF_INVALID_REASONS.some((reason) => reason === value)) result[key] = value;
    if (key === 'report_block_reason' && REPORT_BLOCK_REASONS.some((reason) => reason === value)) result[key] = value;
    if (
      key === 'code' &&
      typeof value === 'string' &&
      (BACKEND_ERROR_CODE_PATTERN.test(value) || (FRONTEND_ERROR_CODES as readonly string[]).includes(value))
    )
      result[key] = value;
    if (
      key === 'status' &&
      typeof value === 'number' &&
      (value === 0 || (Number.isInteger(value) && value >= 100 && value <= 599))
    )
      result[key] = value;
    if (key === 'course_type' && typeof value === 'string' && COURSE_TYPES.includes(value as TCourseType))
      result[key] = value;
    // 성적 보기는 켬·끔 여부만 보내고 실제 성적·평점은 보내지 않는다.
    if (key === 'grades_on' && typeof value === 'boolean') result[key] = value;
    if (key === 'duplicate_type' && ['exact', 'similar'].includes(String(value))) result[key] = value;
    if (key === 'verification_method' && ['school_email', 'transcript'].includes(String(value))) result[key] = value;
    if (key === 'verification_context' && ['place', 'club', 'escalator'].includes(String(value))) result[key] = value;
    // 동아리는 동아리·배너 ID(공개 목록의 번호)와 고정 코드만 보내고, 이름·링크 주소 등 입력값은 보내지 않는다.
    if (
      ['club_id', 'club_banner_id'].includes(key) &&
      typeof value === 'number' &&
      Number.isSafeInteger(value) &&
      value > 0
    )
      result[key] = value;
    if (
      ['club_favorite_on', 'club_favorites_only', 'club_filter_on', 'place_bookmark_on'].includes(key) &&
      typeof value === 'boolean'
    )
      result[key] = value;
    if (key === 'club_entry' && ['card', 'banner'].includes(String(value))) result[key] = value;
    if (key === 'club_banner_target' && ['club', 'internal', 'external'].includes(String(value))) result[key] = value;
    if (key === 'club_filter_group' && ['affiliation', 'field', 'recruitment_status'].includes(String(value)))
      result[key] = value;
    if (
      key === 'club_filter_value' &&
      [...CLUB_AFFILIATIONS, ...CLUB_FIELDS, ...CLUB_RECRUITMENT_STATUSES].some((option) => option.value === value)
    )
      result[key] = value;
    if (key === 'club_sort' && CLUB_SORTS.some((option) => option.value === value)) result[key] = value;
    if (key === 'club_link_area' && ['info', 'recruitment'].includes(String(value))) result[key] = value;
    if (key === 'club_applied' && ['direct', 'pending'].includes(String(value))) result[key] = value;
    if (key === 'club_request_type' && ['REGISTER', 'EDIT', 'RECRUITMENT'].includes(String(value))) result[key] = value;
    // 신고는 사유 코드만 보내고 사용자가 쓴 설명은 보내지 않는다.
    if (
      key === 'report_reason' &&
      [...PLACE_REPORT_REASONS, ...REVIEW_REPORT_REASONS].some((reason) => reason.value === value)
    )
      result[key] = value;
    // 리뷰는 별점 숫자(1~5)만 보내고 본문은 보내지 않는다.
    if (key === 'review_rating' && typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5)
      result[key] = value;
    // 동글맵은 장소명 등 사용자 입력 없이 카테고리 코드만 보낸다. ALL은 '전체' 칩.
    if (
      key === 'place_category' &&
      (value === 'ALL' || value === 'HIDDEN_GEM' || PLACE_CATEGORIES.some((category) => category.value === value))
    )
      result[key] = value;
    // 장소를 연 곳과 시트를 움직인 방법·높이는 정해진 코드만, 목록 순번은 1~1000 정수만 보낸다.
    if (key === 'place_open_from' && PLACE_OPEN_SOURCES.some((source) => source === value)) result[key] = value;
    if (key === 'place_sheet_method' && PLACE_SHEET_METHODS.some((method) => method === value)) result[key] = value;
    if (key === 'place_sheet_stage' && PLACE_SHEET_STAGES.some((stage) => stage === value)) result[key] = value;
    if (
      key === 'place_list_rank' &&
      typeof value === 'number' &&
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 1000
    )
      result[key] = value;
    // 세부 칩은 상세카테고리·숨은 맛집 태그 코드만 보낸다.
    // 웹 성능은 화면 대표 키와 반올림한 정수(ms, CLS는 1000배)만 보낸다.
    if (
      ['vital_page', 'shift_page'].includes(key) &&
      typeof value === 'string' &&
      Object.hasOwn(PAGE_NAMES, value) &&
      !isExcludedPath(value)
    )
      result[key] = value;
    // 밀린 요소는 태그와 스타일 이름(최대 3단계)만 허용한다. GA 값 길이 제한 100자를 넘으면 버린다.
    if (
      key === 'shift_target' &&
      typeof value === 'string' &&
      value.length <= 100 &&
      /^[a-z][a-z0-9]*(\.[a-z][\w-]*)?(>[a-z][a-z0-9]*(\.[a-z][\w-]*)?){0,2}$/i.test(value)
    )
      result[key] = value;
    if (
      ['metric_value', 'lcp_ttfb', 'lcp_load_delay', 'lcp_load_time', 'lcp_render_delay', 'shift_count'].includes(
        key,
      ) &&
      typeof value === 'number' &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= 60000
    )
      result[key] = value;
    if (
      key === 'place_filter' &&
      typeof value === 'string' &&
      (value in PLACE_SUB_CATEGORY_LABELS || PLACE_TAGS.some((tag) => tag.value === value))
    )
      result[key] = value;
  }
  // 맞춤 측정기준을 추가하지 않아도 카드별로 조회할 수 있게 검증된 코드만 복사한다.
  if (name === 'home_card_click' && result.home_card) result.content_id = result.home_card;
  // 주간 리포트에는 HTTP 원문 없이 허용한 서비스와 오류 코드만 전달한다.
  if (name === 'error_shown' && (result.error_source === 'awards' || result.error_source === 'mandalart')) {
    result.content_type = result.error_source;
    result.content_id = result.code ?? 'UNKNOWN_ERROR';
  }
  return result;
};
function sendEvent({ name, params }: TPendingEvent) {
  command('event', name, params);
  const generation = identityGeneration;
  recordServiceUse(
    name,
    (receive) =>
      command('get', GA_ID, 'session_id', (id: unknown) => {
        if (generation === identityGeneration && canSend()) receive(id);
      }),
    () => trackEvent('multi_service_use'),
  );
}

// 저장 응답이 늦게 와도 다른 계정의 성과로 남기지 않는다. 권한 확인 전에는 브라우저 기록도 보류한다.
export const withAnalyticsMember = (owner: number | null, record: () => void) => {
  if (owner === null || !enabledEnvironment() || !consent || identity === 'excluded' || !safeLocation()) return;
  const run = () => {
    if (canSend() && userId === owner) record();
  };
  if (identity === 'pending') {
    if (pending.length < 100) pending.push(run);
  } else run();
};

export function trackEvent(name: TAnalyticsEvent, params: Record<string, unknown> = {}) {
  if (!enabledEnvironment() || !consent || identity === 'excluded' || !safeLocation() || !EVENT_NAMES[name]) return;
  const safeParams = sanitizeParams(name, params);
  const payload = {
    ...safeParams,
    ...(PAGE_NAMES['/awards'] && awardJourney(name, safeParams, previousWasAwards)),
    ...pageParams(),
    page_referrer: safeReferrer(),
    event_label_ko: EVENT_NAMES[name],
    page_visit_id: visitId,
  };
  if (identity === 'pending') {
    if (pending.length < 100) pending.push({ name, params: payload });
    return;
  }
  if (activate()) sendEvent({ name, params: payload });
}
export const trackOncePerVisit = (name: TAnalyticsEvent, params: Record<string, unknown> = {}, discriminator = '') => {
  const key = `${name}:${discriminator}`;
  if (once.has(key)) return;
  once.add(key);
  trackEvent(name, params);
};
/** 뒤로가기도 새 방문으로 세고 StrictMode·동일 전환의 반복 알림만 합친다. */
export const trackPageView = (path: string, key: string) => {
  const pathname = path.split(/[?#]/)[0] || '/';
  document.title = pageTitle(pathname);
  activate();
  if (!safeLocation()) return clearVisitPaths();
  if (visitKey === `${key}:${pathname}`) return;
  visitKey = `${key}:${pathname}`;
  recordVisitPath(pathname);
  visitId = createAttemptId();
  once = new Set();
  trackEvent('page_view');
  if (pathname === '/awards' || pathname === '/mandalart' || pathname === '/my-page/mandalart') {
    const service = pathname === '/awards' ? 'awards' : 'mandalart';
    trackEvent(service === 'awards' ? 'awards_visit' : 'mandalart_visit');
    const method = pathname === '/my-page/mandalart' ? null : invitationSource(service, window.location.search);
    if (method) trackEvent(service === 'awards' ? 'awards_share_visit' : 'mandalart_share_visit', { method });
  }
  // 도착한 화면에서 기록해 기본 페이지 경로와 제목으로 다음 행선지를 집계한다.
  if (previousWasAwards && pathname !== '/awards') trackEvent('awards_next_page');
  previousWasAwards = pathname === '/awards' && consent && identity !== 'excluded' && enabledEnvironment();
};
export const getAnalyticsIdentityGeneration = () => identityGeneration;
