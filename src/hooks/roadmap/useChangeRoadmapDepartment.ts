import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { putRoadmapDepartment } from '@/apis/roadmap/roadmap';
import type { TDepartmentChangeType } from '@/constants/analytics';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation } from '@/hooks/customQuery';
import type { TDepartmentChoice } from '@/types/department';
import { trackEvent } from '@/utils/analytics/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { getErrorMessage } from '@/utils/error';
import { clearUnsavedPlan, waitForRoadmapSave } from '@/utils/roadmap/saveQueue';

type TVariables = { choice: TDepartmentChoice; type: Extract<TDepartmentChangeType, 'first' | 'change'> };

// 신입생의 학과 선택과 변경 훅. 서버가 담은 과목을 비우고 새 학과의 졸업 요건으로 만든 로드맵을 돌려준다.
export default function useChangeRoadmapDepartment() {
  const queryClient = useQueryClient();

  return useCoreMutation(
    async ({ choice }: TVariables) => {
      // 보내는 중인 예전 계획이 새 학과에 저장되지 않도록 먼저 끝낸다.
      await waitForRoadmapSave();
      return putRoadmapDepartment(choice);
    },
    {
      onSuccess: (roadmap, { type }) => {
        trackEvent('roadmap_department_select', { department_change_type: type });
        clearUnsavedPlan();
        queryClient.setQueryData(QUERY_KEYS.GET_ROADMAP, roadmap);
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.GET_ROADMAP_RECOMMENDATIONS });
      },
      onError: (error) => {
        trackErrorShown('roadmap', error);
        toast.error(getErrorMessage(error) ?? '학과를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.');
      },
      // 실패하면 바꾸기 직전에 저장한 계획을 다시 받은 뒤 화면을 연다.
      onSettled: (_data, error) =>
        error ? queryClient.invalidateQueries({ queryKey: QUERY_KEYS.GET_ROADMAP }) : undefined,
    },
  );
}
