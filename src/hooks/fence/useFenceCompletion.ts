/**
 * [울타리치기] 회원의 완성 시간 제출 및 기록 확인.
 * 완성 순간에 확정한 경과 시간은 유지하고, 서버 확인은 해당 판의 저장 여부와 갱신 표시에만 반영한다.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

import { postFenceCompletion } from '@/apis/fence/fence';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation } from '@/hooks/customQuery';
import { useAuthStore } from '@/stores/authStore';
import { type TFenceResultConfirmation, useModalStore } from '@/stores/modalStore';
import type { TFenceCompletionRequest, TFenceStatistics } from '@/types/fence/TFence';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { getMemberIdFromAccessToken } from '@/utils/auth/authRole';
import { acknowledgePointReward } from '@/utils/point/pointReward';

type TFenceSubmission = { attemptId: symbol; memberId: number; body: TFenceCompletionRequest };

export default function useFenceCompletion() {
  const client = useQueryClient();
  const confirmation = useRef<{ attemptId: symbol; patch: TFenceResultConfirmation | null } | null>(null);
  const confirm = (attemptId: symbol, patch: TFenceResultConfirmation) => {
    if (confirmation.current?.attemptId === attemptId) confirmation.current = { attemptId, patch };
    useModalStore.getState().updateFenceResult(attemptId, patch);
  };
  // 응답을 기다리는 사이 계정이 바뀌었으면 다른 회원 화면에 반영하지 않는다.
  const sameMember = (memberId: number) => getMemberIdFromAccessToken(useAuthStore.getState().accessToken) === memberId;

  const mutation = useCoreMutation(({ body }: TFenceSubmission) => postFenceCompletion(body), {
    retry: false,
    onSuccess: async (result, { attemptId, memberId, body }) => {
      if (!sameMember(memberId)) return;
      const queryKey = QUERY_KEYS.FENCE_STATISTICS(memberId);
      await client.cancelQueries({ queryKey });
      if (!sameMember(memberId)) return;
      // 먼저 저장된 판의 응답이 늦게 와도 뒤에 저장된 통계가 되돌아가지 않게 한다.
      client.setQueryData<TFenceStatistics>(queryKey, (current) =>
        current && current.totalSolved > result.statistics.totalSolved ? current : result.statistics,
      );
      confirm(attemptId, {
        newRecord: result.newRecord && result.elapsedSeconds === body.elapsedSeconds,
        confirmed: true,
      });
      const targetId = Number(result.solvedDate.replaceAll('-', ''));
      void acknowledgePointReward({ reason: 'FENCE_SOLVED', targetId }).then((amount) => {
        if (!sameMember(memberId) || amount !== 10) return;
        void client.invalidateQueries({ queryKey: QUERY_KEYS.GET_POINT_SUMMARY });
        void client.invalidateQueries({ queryKey: QUERY_KEYS.GET_POINT_HISTORIES });
        toast.success('오늘의 첫 정답으로 10P가 적립되었습니다!', { id: `fence-reward:${memberId}:${targetId}` });
      });
    },
    onError: (error, { attemptId, memberId }) => {
      if (!sameMember(memberId)) return;
      confirm(attemptId, { newRecord: false, confirmed: false });
      toast.error(error.response?.data?.message ?? '기록을 저장하지 못했어요. 잠시 후 다시 시도해주세요.');
      trackErrorShown('fence', error);
    },
  });

  return {
    save: (attemptId: symbol, memberId: number, body: TFenceCompletionRequest) => {
      confirmation.current = { attemptId, patch: null };
      mutation.mutate({ attemptId, memberId, body });
    },
    confirmed: (attemptId: symbol) =>
      confirmation.current?.attemptId === attemptId ? confirmation.current.patch : null,
  };
}
