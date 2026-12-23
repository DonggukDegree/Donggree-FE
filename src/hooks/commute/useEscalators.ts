/** [에스컬레이터 실시간] 등굣길 에스컬레이터 상태 조회와 제보 */
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getEscalators, putEscalatorReport } from '@/apis/commute/escalator';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation, useCoreQuery } from '@/hooks/customQuery';
import { useModalStore } from '@/stores/modalStore';
import { trackErrorShown } from '@/utils/analytics/analyticsError';

const NOT_VERIFIED_CODE = 'COMMUTE403_1';

export function useEscalators() {
  // 등교 중에 다시 열면 바뀐 상태가 바로 보이게 한다.
  return useCoreQuery(QUERY_KEYS.GET_ESCALATORS, getEscalators, { staleTime: 60_000, refetchOnWindowFocus: true });
}

export function useReportEscalator() {
  const queryClient = useQueryClient();
  const { closeModal, openStudentVerification } = useModalStore.getState();
  return useCoreMutation(putEscalatorReport, {
    onSuccess: (escalators) => {
      queryClient.setQueryData(QUERY_KEYS.GET_ESCALATORS, escalators);
      closeModal();
      toast.success('알려 주셔서 고마워요');
    },
    onError: (error) => {
      if (error.response?.data?.code === NOT_VERIFIED_CODE) {
        openStudentVerification('escalator');
        return;
      }
      trackErrorShown('mutation', error);
      toast.error('제보를 보내지 못했어요. 다시 시도해 주세요');
    },
  });
}
