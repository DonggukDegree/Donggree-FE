/** [분석 > 올해의 어워즈] 로그인 유도 출처와 복귀 경로에 영향을 주지 않는 별도 유입 구분 */
import type { TAnalyticsEvent } from '@/constants/analytics';

const KEY = 'analytics.awardJourney';
const MAX_AGE = 30 * 60 * 1000;
type TJourney = {
  at: number;
  route: 'awards_direct' | 'awards_via_page';
  attempt?: string;
  onboarding?: boolean;
};

export function clearAwardJourney() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // 저장소가 차단된 환경에서는 화면 간 연결을 생략한다.
  }
}

// 같은 탭에서 어워즈를 떠난 뒤 30분 이내의 로그인만 연결한다.
// 실제 카카오 로그인 시도의 임시 ID가 일치해야 콜백 성공과 실패를 구분한다.
export function awardJourney(name: TAnalyticsEvent, params: Record<string, unknown>, fromAwards: boolean) {
  if (
    name !== 'page_view' &&
    name !== 'login_click' &&
    name !== 'login_success' &&
    name !== 'login_failure' &&
    name !== 'onboarding_complete'
  )
    return;
  try {
    const storage = window.sessionStorage;
    const path = window.location.pathname;
    if (name === 'page_view' && path === '/awards') {
      clearAwardJourney();
      return;
    }
    if (name === 'page_view' && fromAwards) {
      const route = path === '/login' ? 'awards_direct' : 'awards_via_page';
      storage.setItem(KEY, JSON.stringify({ at: Date.now(), route }));
    }
    const raw = storage.getItem(KEY);
    if (!raw) return;
    const data: TJourney = JSON.parse(raw);
    const age = Date.now() - data.at;
    if (
      typeof data.at !== 'number' ||
      age < 0 ||
      age > MAX_AGE ||
      (data.route !== 'awards_direct' && data.route !== 'awards_via_page')
    ) {
      clearAwardJourney();
      return;
    }
    if (name === 'page_view') {
      if (path !== '/login') {
        if (path !== '/login/callback' && !data.onboarding && data.route === 'awards_direct') {
          storage.setItem(KEY, JSON.stringify({ at: data.at, route: 'awards_via_page' }));
        }
        return;
      }
    } else if (name === 'login_click') {
      if (typeof params.attempt_id !== 'string') return;
      storage.setItem(KEY, JSON.stringify({ at: data.at, route: data.route, attempt: params.attempt_id }));
    } else if (name === 'onboarding_complete') {
      if (data.onboarding !== true) return;
      clearAwardJourney();
    } else {
      if (!data.attempt || data.attempt !== params.attempt_id) return;
      if (name === 'login_success' && params.login_new_member === true) {
        storage.setItem(KEY, JSON.stringify({ at: data.at, route: data.route, onboarding: true }));
      } else if (name === 'login_failure') {
        storage.setItem(KEY, JSON.stringify({ at: data.at, route: data.route }));
      } else clearAwardJourney();
    }
    return { content_group: data.route };
  } catch {
    // 분석용 저장소 오류가 로그인 흐름에 영향을 주지 않는다.
    return;
  }
}
