/** [만다라트] 회원별 저장본과 버전 관리. 이전 회원의 응답을 재사용하지 않는다. */
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getMandalart, saveMandalart } from '@/apis/mandalart/mandalart';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation, useCoreQuery } from '@/hooks/customQuery';
import { useAuthStore } from '@/stores/authStore';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { getMemberIdFromAccessToken } from '@/utils/auth/authRole';
import { getErrorStatus } from '@/utils/error';

export default function useMandalart(memberId: number | null) {
  const client = useQueryClient();
  const key = QUERY_KEYS.MANDALART(memberId);
  const query = useCoreQuery(key, ({ signal }) => getMandalart(signal), {
    enabled: memberId !== null,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const save = useCoreMutation(saveMandalart, {
    onSuccess: (result) => {
      if (getMemberIdFromAccessToken(useAuthStore.getState().accessToken) !== memberId) return;
      client.setQueryData(key, result);
      void client.invalidateQueries({ queryKey: key, refetchType: 'none' });
    },
    onError: (error) => {
      trackErrorShown('mandalart', error);
      if (getErrorStatus(error) === 409) {
        toast.error('다른 화면에서 저장한 내용이 있어요. 최신 기록을 다시 불러와 주세요.', {
          action: { label: '다시 열기', onClick: () => window.location.reload() },
        });
      } else toast.error('저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    },
  });
  return { query, save };
}
