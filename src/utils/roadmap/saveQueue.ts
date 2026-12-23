/** [수강 로드맵] 자동 저장 대기열. 바꿀 때마다 잠시 모았다가 마지막 계획만 차례로 보낸다. */
import type { TRoadmap, TRoadmapPlan } from '@/types/roadmap/TRoadmap';

export const SAVE_DELAY = 500;

export type TSaveStatus = 'saved' | 'saving' | 'failed';

interface ISaveQueueOptions {
  owner: number | null; // 저장하지 못한 계획을 다른 계정에 보내지 않기 위한 회원 번호
  initial: TRoadmapPlan | null; // 지난 화면에서 저장하지 못한 계획
  send: (plan: TRoadmapPlan) => Promise<TRoadmap>;
  onSaved: (roadmap: TRoadmap) => void;
  onStatus: (status: TSaveStatus) => void;
}

let lastSave: Promise<void> = Promise.resolve();
// 화면을 나가며 보낸 저장이 끝날 때까지 기다린다. 실패해도 멈추지 않는다.
export const waitForRoadmapSave = () => lastSave;

// 저장하지 못하고 화면을 나갔을 때 다시 열면 이어서 저장할 수 있게 남겨 두는 계획.
let unsaved: { owner: number | null; plan: TRoadmapPlan } | null = null;
export const getUnsavedPlan = (owner: number | null) => (unsaved?.owner === owner ? unsaved.plan : null);

export const clearUnsavedPlan = () => {
  unsaved = null;
};

export const createSaveQueue = ({ owner, initial, send, onSaved, onStatus }: ISaveQueueOptions) => {
  let waiting = initial;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sending = false;
  let closed = false;

  // 늦게 끝난 이전 저장이 최신 계획을 덮어쓰지 않도록 한 번에 하나씩만 보낸다.
  const sendWaiting = async () => {
    while (waiting) {
      const plan = waiting;
      waiting = null;
      try {
        const saved = await send(plan);
        if (!waiting) unsaved = null;
        onSaved(saved);
        if (!waiting) onStatus('saved');
      } catch {
        // 그사이 고친 계획이 없으면 실패한 계획을 다시 보낼 수 있게 남긴다.
        waiting ??= plan;
        unsaved = { owner, plan: waiting };
        onStatus('failed');
        break;
      }
    }
    sending = false;
  };

  const flush = () => {
    clearTimeout(timer);
    if (closed || sending || !waiting) return;
    sending = true;
    lastSave = sendWaiting();
  };

  const add = (plan: TRoadmapPlan) => {
    waiting = plan;
    unsaved = { owner, plan };
    onStatus('saving');
    clearTimeout(timer);
    timer = setTimeout(flush, SAVE_DELAY);
  };

  // 학과를 바꾸면 계획이 비워진다. 지금까지 고친 것만 보내고, 그 뒤로는 예전 계획을 다시 보내지 않는다.
  const close = () => {
    flush();
    closed = true;
  };

  return { add, flush, close };
};
