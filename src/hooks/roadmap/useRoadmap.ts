import { getRoadmap } from '@/apis/roadmap/roadmap';
import { ERROR_CODE } from '@/constants/errorCodes';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreQuery } from '@/hooks/customQuery';
import { useAuthStore } from '@/stores/authStore';
import { trackRoadmapEntry } from '@/utils/analytics/roadmapJourney';
import { getMemberIdFromAccessToken } from '@/utils/auth/authRole';
import { getErrorCode } from '@/utils/error';
import { waitForRoadmapSave } from '@/utils/roadmap/saveQueue';

// 수강 로드맵 조회 훅. 다른 기기에서 고친 계획을 예전 값으로 덮어쓰지 않도록 화면을 열 때마다 새로 받는다.
// 방금 떠난 화면의 저장이 남아 있으면 끝난 뒤에 받는다.
export default function useRoadmap() {
  return useCoreQuery(
    QUERY_KEYS.GET_ROADMAP,
    async () => {
      await waitForRoadmapSave();
      const owner = getMemberIdFromAccessToken(useAuthStore.getState().accessToken);
      try {
        const roadmap = await getRoadmap();
        trackRoadmapEntry(owner, !!roadmap.freshman);
        return roadmap;
      } catch (error) {
        const code = getErrorCode(error);
        if (code === ERROR_CODE.ROADMAP_DEPARTMENT_REQUIRED) trackRoadmapEntry(owner, true);
        if (code === ERROR_CODE.NO_GRADUATION_REPORT) trackRoadmapEntry(owner, false);
        throw error;
      }
    },
    { staleTime: 0, gcTime: 0, refetchOnReconnect: false },
  );
}
