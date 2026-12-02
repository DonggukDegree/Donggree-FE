/**
 * [울타리치기] 회원 완성 기록 저장
 * 서버가 정답·풀이 시간을 확인해 통계와 하루 1회 10P를 반영하고, 그 결과를 결과 창에 합친다.
 * 결과 창보다 응답이 먼저 오면 잃지 않도록 확인값을 보관해 두었다가 창을 열 때 꺼내 쓴다.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

import { postFenceCompletion } from '@/apis/fence/fence';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation } from '@/hooks/customQuery';
import { useAuthStore } from '@/stores/authStore';
import { type IFenceResultContent, useModalStore } from '@/stores/modalStore';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import { getMemberIdFromAccessToken } from '@/utils/auth/authRole';
import { acknowledgePointReward } from '@/utils/point/pointReward';

export default function useFenceCompletion(memberId: number | null) {
  const client = useQueryClient();
  const confirmation = useRef<Partial<IFenceResultContent> | null>(null);
  const confirm = (patch: Partial<IFenceResultContent>) => {
    confirmation.current = patch;
    useModalStore.getState().updateFenceResult(patch);
  };
  // 응답을 기다리는 사이 계정이 바뀌었으면 다른 회원 화면에 반영하지 않는다.
  const sameMember = () => getMemberIdFromAccessToken(useAuthStore.getState().accessToken) === memberId;

  const mutation = useCoreMutation(postFenceCompletion, {
    retry: false,
    onSuccess: (result) => {
      if (!sameMember()) return;
      client.setQueryData(QUERY_KEYS.FENCE_STATISTICS(memberId), result.statistics);
      confirm({ elapsedSeconds: result.elapsedSeconds, newRecord: result.newRecord, confirmed: true });
      const targetId = Number(result.solvedDate.replaceAll('-', ''));
      void acknowledgePointReward({ reason: 'FENCE_SOLVED', targetId }).then((amount) => {
        if (!sameMember() || amount !== 10) return;
        void client.invalidateQueries({ queryKey: QUERY_KEYS.GET_POINT_SUMMARY });
        void client.invalidateQueries({ queryKey: QUERY_KEYS.GET_POINT_HISTORIES });
        toast.success('오늘의 첫 정답으로 10P가 적립되었습니다!', { id: `fence-reward:${memberId}:${targetId}` });
      });
    },
    onError: (error) => {
      confirm({ confirmed: false });
      toast.error(error.response?.data?.message ?? '기록을 저장하지 못했어요. 잠시 후 다시 시도해주세요.');
      trackErrorShown('fence', error);
    },
  });

  return {
    /** 새 완성을 서버에 보낸다. 이전 판의 확인값은 비운다. */
    save: (token: string, state: string) => {
      confirmation.current = null;
      mutation.mutate({ token, state });
    },
    /** 결과 창을 열 때 합칠, 이미 도착한 서버 확인값. */
    confirmed: () => confirmation.current,
    reset: () => {
      confirmation.current = null;
    },
  };
}
