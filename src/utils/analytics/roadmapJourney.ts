/** [분석 > 수강 로드맵] 같은 브라우저의 계정별 최초 행동. 계획 내용과 회원 번호는 이벤트에 포함하지 않는다. */
import { trackEvent, withAnalyticsMember } from '@/utils/analytics/analytics';

const DAY = 86400000;
const koreanDay = (time: number) => Math.floor((time + 9 * 3600000) / DAY);

type TJourney = { entered?: boolean; firstSave?: number; hasPlan?: boolean; reedited?: boolean };
const memory = new Map<number, TJourney>();

function record(owner: number | null, change: (state: TJourney) => void) {
  if (owner === null) return;
  withAnalyticsMember(owner, () => {
    const key = 'analytics.roadmap.v1.' + owner;
    let state = memory.get(owner) ?? {};
    try {
      const stored = JSON.parse(window.localStorage.getItem(key) ?? 'null');
      if (stored && typeof stored === 'object')
        state = {
          entered: stored.entered === true,
          firstSave: Number.isSafeInteger(stored.firstSave) ? stored.firstSave : undefined,
          hasPlan: stored.hasPlan === true,
          reedited: stored.reedited === true,
        };
    } catch {
      // 저장소가 차단되면 현재 문서 안에서만 중복을 제거한다.
    }
    change(state);
    memory.set(owner, state);
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // 분석 기록 오류가 사용자 계획 저장 결과에 영향을 주지 않게 한다.
    }
  });
}

export function trackRoadmapEntry(owner: number | null, freshman: boolean) {
  record(owner, (state) => {
    if (state.entered) return;
    state.entered = true;
    trackEvent(freshman ? 'roadmap_entry_freshman' : 'roadmap_entry_current');
  });
}

export function trackRoadmapSaved(owner: number | null, hasCourses: boolean, editedAt: number | undefined) {
  const savedAt = Date.now();
  record(owner, (state) => {
    trackEvent('roadmap_save_success');
    // 목표 학점이나 학기만 저장한 경우도 재편집 기준점이지만 활성화는 과목이 있어야 한다.
    if (!state.firstSave) {
      state.firstSave = savedAt;
      trackEvent('roadmap_first_save');
    }
    if (hasCourses && !state.hasPlan) {
      state.hasPlan = true;
      trackEvent('roadmap_first_plan');
    }
    // 자정을 지나 도착한 응답과 전날 실패한 요청의 자동 재시도는 재편집이 아니다.
    if (
      !state.reedited &&
      editedAt !== undefined &&
      koreanDay(editedAt) > koreanDay(state.firstSave) &&
      savedAt >= editedAt &&
      savedAt - state.firstSave <= 7 * DAY
    ) {
      state.reedited = true;
      trackEvent('roadmap_reedit');
    }
  });
}
