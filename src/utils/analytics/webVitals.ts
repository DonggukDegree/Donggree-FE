/**
 * [공통 > 분석] 실사용자 웹 성능(코어 웹 바이탈) 수집
 * 실제 방문자 브라우저에서 잰 LCP·INP·CLS·FCP·TTFB를 공용 GA 발송 경로(trackEvent)로 보낸다.
 * 관리자 화면 제외·동의·회원 확인 규칙은 trackEvent가 그대로 적용한다.
 *
 * - 화면 전환(SPA) 뒤의 지표는 재지 않는다. 지표는 처음 연 화면(vital_page) 기준이고,
 *   CLS·INP는 그 방문 전체(화면을 떠날 때까지)의 값이다.
 * - 그래서 CLS는 가장 크게 밀린 순간의 화면(shift_page)·요소(shift_target)와 밀린 횟수(shift_count)를 함께 보낸다.
 *   요소는 태그와 스타일 이름만 쓰고, 화면 문구·id·입력값은 넣지 않는다.
 * - 값은 주간 리포트가 GA에서 분포를 받아 p75를 계산할 수 있게 반올림해 보낸다.
 * - 라이브러리는 첫 화면 이후 지연 로드한다. 지난 기록(buffered)으로 재기 때문에 늦게 불러도 값은 같다.
 */
import type { MetricWithAttribution } from 'web-vitals/attribution';

import type { TAnalyticsEvent } from '@/constants/analytics';
import { getPageKey, isExcludedPath, trackEvent } from '@/utils/analytics/analytics';

const VITAL_EVENTS = {
  LCP: 'web_vital_lcp',
  INP: 'web_vital_inp',
  CLS: 'web_vital_cls',
  FCP: 'web_vital_fcp',
  TTFB: 'web_vital_ttfb',
} as const satisfies Record<MetricWithAttribution['name'], TAnalyticsEvent>;

// 반올림 단위(ms). CLS는 1000배 정수로 보내고 0.01 단위로 묶는다.
const STEP: Record<MetricWithAttribution['name'], number> = { LCP: 100, FCP: 100, TTFB: 100, INP: 10, CLS: 10 };
export const VITAL_MAX = 60_000;

const roundTo = (value: number, step: number) => Math.min(VITAL_MAX, Math.max(0, Math.round(value / step) * step));

// 밀린 순간의 화면과 요소를 한 문자열로 넘겨받기 위한 구분자. 화면 키와 요소 이름에는 쓰이지 않는다.
const SHIFT_SEPARATOR = '|';
const SHIFT_TARGET_DEPTH = 3;
const PLAIN_CLASS = /^[a-z][\w-]*$/i;

/** 요소를 '부모>자식' 3단계의 태그.첫 스타일 이름으로 나타낸다. 예: div.mx-auto>footer.w-full */
export const describeShiftTarget = (node: Node | null) => {
  const parts: string[] = [];
  let element = node && node.nodeType !== 1 ? node.parentElement : (node as Element | null);
  while (element && parts.length < SHIFT_TARGET_DEPTH) {
    const className = Array.from(element.classList).find((name) => PLAIN_CLASS.test(name));
    parts.unshift(`${element.tagName.toLowerCase()}${className ? `.${className}` : ''}`);
    element = element.parentElement;
  }
  return parts.join('>');
};

/** 지표 하나를 GA 이벤트 이름과 파라미터로 바꾼다. 보낼 수 없는 값이면 null. */
export const toVitalEvent = (metric: MetricWithAttribution, landingPath: string, currentPath: string) => {
  // 뒤로가기 캐시 복원은 그 순간의 화면이 측정 대상이다.
  const path = metric.navigationType === 'back-forward-cache' ? currentPath : landingPath;
  const page = getPageKey(path);
  if (!page || isExcludedPath(path) || !Number.isFinite(metric.value)) return null;
  const raw = metric.name === 'CLS' ? metric.value * 1000 : metric.value;
  const params: Record<string, number | string> = {
    vital_page: page,
    metric_value: roundTo(raw, STEP[metric.name]),
  };
  if (metric.name === 'LCP') {
    const { timeToFirstByte, resourceLoadDelay, resourceLoadDuration, elementRenderDelay } = metric.attribution;
    params.lcp_ttfb = roundTo(timeToFirstByte, 10);
    params.lcp_load_delay = roundTo(resourceLoadDelay, 10);
    params.lcp_load_time = roundTo(resourceLoadDuration, 10);
    params.lcp_render_delay = roundTo(elementRenderDelay, 10);
  }
  if (metric.name === 'CLS' && metric.attribution.largestShiftTarget) {
    const [shiftPage = '', shiftTarget = ''] = metric.attribution.largestShiftTarget.split(SHIFT_SEPARATOR);
    if (shiftPage) params.shift_page = shiftPage;
    if (shiftTarget) params.shift_target = shiftTarget;
    params.shift_count = metric.entries.length;
  }
  return { name: VITAL_EVENTS[metric.name], params };
};

/** 처음 연 화면 주소를 받아 지표 수집을 시작한다. 실패해도 서비스 이용에는 영향이 없다. */
export const initWebVitals = async (landingPath: string) => {
  try {
    const { onCLS, onFCP, onINP, onLCP, onTTFB } = await import('web-vitals/attribution');
    const report = (metric: MetricWithAttribution) => {
      const event = toVitalEvent(metric, landingPath, window.location.pathname);
      if (event) trackEvent(event.name, event.params);
    };
    onLCP(report);
    onINP(report);
    // 밀림이 일어난 순간에 불리므로 그때의 화면을 함께 남긴다. 보낼 때는 이미 다른 화면일 수 있다.
    onCLS(report, {
      generateTarget: (node) =>
        `${getPageKey(window.location.pathname) ?? ''}${SHIFT_SEPARATOR}${describeShiftTarget(node)}`,
    });
    onFCP(report);
    onTTFB(report);
  } catch {
    /* 성능 수집 실패는 서비스 이용을 중단시키지 않는다. */
  }
};
