/** [수강 로드맵] 계획 자동 저장. 다른 화면으로 가거나 앱을 내리면 기다리지 않고 바로 저장한다. */
import { useEffect, useState } from 'react';

import { putRoadmap } from '@/apis/roadmap/roadmap';
import { useCoreMutation } from '@/hooks/customQuery';
import useUnsavedChangesWarning from '@/hooks/useUnsavedChangesWarning';
import type { TRoadmap, TRoadmapPlan } from '@/types/roadmap/TRoadmap';
import { trackEvent, withAnalyticsMember } from '@/utils/analytics/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { trackRoadmapSaved } from '@/utils/analytics/roadmapJourney';
import { createSaveQueue, type TSaveStatus } from '@/utils/roadmap/saveQueue';

// 실패 후 같은 계획을 다시 보낼 때에도 사용자가 실제로 고친 시각을 유지한다.
const editTimes = new WeakMap<TRoadmapPlan, number>();

export default function useRoadmapAutosave(
  owner: number | null,
  initial: TRoadmapPlan | null,
  onSaved: (roadmap: TRoadmap) => void,
) {
  const [status, setStatus] = useState<TSaveStatus>(initial ? 'failed' : 'saved');
  const { mutateAsync } = useCoreMutation((plan: TRoadmapPlan) => putRoadmap(plan), {
    // 화면 안의 안내와 다시 저장 버튼으로 알리므로 토스트는 띄우지 않는다.
    // 오프라인이면 기다리지 않고 바로 실패로 알린다.
    networkMode: 'always',
    onSuccess: (saved, plan) => trackRoadmapSaved(owner, saved.plan.courses.length > 0, editTimes.get(plan)),
    onError: (error) => {
      withAnalyticsMember(owner, () => trackEvent('roadmap_save_failure'));
      trackErrorShown('roadmap', error);
    },
  });
  const [queue] = useState(() => createSaveQueue({ owner, initial, send: mutateAsync, onSaved, onStatus: setStatus }));

  useEffect(() => {
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') queue.flush();
    };
    document.addEventListener('visibilitychange', flushWhenHidden);
    window.addEventListener('online', queue.flush);
    return () => {
      document.removeEventListener('visibilitychange', flushWhenHidden);
      window.removeEventListener('online', queue.flush);
      queue.flush();
    };
  }, [queue]);
  useUnsavedChangesWarning(status !== 'saved');

  const save = (plan: TRoadmapPlan) => {
    editTimes.set(plan, Date.now());
    queue.add(plan);
  };
  return { save, retry: queue.flush, close: queue.close, failed: status === 'failed' };
}
