/** [공통 > 분석] 화면 노출이나 메뉴 선택이 아닌 서비스 안의 행동만 센다. */
import type { TAnalyticsEvent } from '@/constants/analytics';

const SERVICES: Partial<Record<TAnalyticsEvent, string>> = {
  graduation_check: 'study',
  pdf_upload: 'study',
  roadmap_save_success: 'study',
  place_select: 'map',
  place_review_submit: 'map',
  club_select: 'clubs',
  club_favorite_toggle: 'clubs',
  mystery_guess_submitted: 'games',
  fence_first_input: 'games',
  fence_completed: 'games',
  awards_poster_view: 'awards',
  mandalart_complete: 'mandalart',
  mandalart_save: 'mandalart',
};

const KEY = 'analytics.serviceSession';
let memory = '';

// 여러 탭에서 같은 GA 세션이면 첫 서비스와 달라진 시점에만 신호를 보낸다.
// 저장소를 막은 브라우저는 현재 문서에서만 비교한다. 세션 번호는 이벤트에 싣지 않는다.
export function recordServiceUse(
  name: TAnalyticsEvent,
  getSession: (receive: (id: unknown) => void) => void,
  notify: () => void,
) {
  const service = SERVICES[name];
  if (!service) return;
  getSession((id) => {
    if (typeof id !== 'string' && typeof id !== 'number') return;
    if (!/^\d{1,16}$/.test(String(id)) || Number(id) <= 0) return;
    let previous = memory;
    try {
      previous = window.localStorage.getItem(KEY) ?? memory;
    } catch {
      // 메모리로 대체
    }
    const [last, first] = previous.split(':');
    if (Number(last) > Number(id)) return;
    const same = last === String(id);
    if (same && (first === service || first === 'multiple')) return;
    const multiple = same && first && Object.values(SERVICES).includes(first);
    memory = String(id) + ':' + (multiple ? 'multiple' : service);
    try {
      window.localStorage.setItem(KEY, memory);
    } catch {
      // 메모리로 대체
    }
    if (multiple) notify();
  });
}
