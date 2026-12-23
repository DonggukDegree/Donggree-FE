import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { putReportDepartment } from '@/apis/report/report';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation } from '@/hooks/customQuery';
import type { TDepartmentChoice } from '@/types/department';
import { trackEvent } from '@/utils/analytics/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { getErrorMessage } from '@/utils/error';
import { clearUnsavedPlan, waitForRoadmapSave } from '@/utils/roadmap/saveQueue';

// 졸업 요건 기준 학과 변경 훅. null이면 성적표의 원래 학과로 되돌린다.
export default function useChangeReportDepartment() {
  const queryClient = useQueryClient();

  return useCoreMutation(
    async (choice: TDepartmentChoice | null) => {
      // 방금 나온 로드맵의 저장이 남아 있으면 비운 계획을 덮어쓰지 않도록 먼저 끝낸다.
      await waitForRoadmapSave();
      return putReportDepartment(choice);
    },
    {
      onSuccess: (reports, choice) => {
        const restored = choice === null;
        trackEvent('report_department_change', { department_change_type: restored ? 'restore' : 'change' });
        clearUnsavedPlan();
        queryClient.setQueryData(QUERY_KEYS.GET_USER_REPORTS, reports);
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.REPORTS_ROOT });
        toast.success(
          restored
            ? '성적표의 원래 학과로 되돌렸어요.'
            : '졸업 요건 기준을 바꿨어요. 전공 과목의 이수 구분을 확인해 주세요.',
        );
      },
      onError: (error) => {
        trackErrorShown('academic_records', error);
        toast.error(getErrorMessage(error) ?? '학과를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.');
      },
    },
  );
}
