/** [수강 로드맵] 자동 저장 대기열. 바꿀 때마다 잠시 모았다가 마지막 계획만 차례로 보낸다. */
import type { TRoadmap, TRoadmapPlan } from '@/types/roadmap/TRoadmap';

export const SAVE_DELAY = 500;

export type TSaveStatus = 'saved' | 'saving' | 'failed';

interface ISaveQueueHandlers {
  send: (plan: TRoadmapPlan) => Promise<TRoadmap>;
  onSaved: (roadmap: TRoadmap) => void;
  onStatus: (status: TSaveStatus) => void;
}

let lastSave: Promise<void> = Promise.resolve();
// 화면을 나가며 보낸 저장이 끝날 때까지 기다린다. 실패해도 멈추지 않는다.
export const waitForRoadmapSave = () => lastSave;

export const createSaveQueue = ({ send, onSaved, onStatus }: ISaveQueueHandlers) => {
  let waiting: TRoadmapPlan | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sending = false;

  // 늦게 끝난 이전 저장이 최신 계획을 덮어쓰지 않도록 한 번에 하나씩만 보낸다.
  const sendWaiting = async () => {
    while (waiting) {
      const plan = waiting;
      waiting = null;
      try {
        const saved = await send(plan);
        onSaved(saved);
        if (!waiting) onStatus('saved');
      } catch {
        // 그사이 고친 계획이 없으면 실패한 계획을 다시 보낼 수 있게 남긴다.
        waiting ??= plan;
        onStatus('failed');
        break;
      }
    }
    sending = false;
  };

  const flush = () => {
    clearTimeout(timer);
    if (sending || !waiting) return;
    sending = true;
    lastSave = sendWaiting();
  };

  const add = (plan: TRoadmapPlan) => {
    waiting = plan;
    onStatus('saving');
    clearTimeout(timer);
    timer = setTimeout(flush, SAVE_DELAY);
  };

  return { add, flush };
};
