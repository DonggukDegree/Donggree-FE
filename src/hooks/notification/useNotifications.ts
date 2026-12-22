/** [알림] 받은 알림 목록과 읽음. 누르자마자 읽음으로 바꾸고 서버 저장에 실패하면 목록을 다시 받아 맞춘다. */
import { useQueryClient } from '@tanstack/react-query';

import { getNotifications, postAllNotificationsRead, postNotificationRead } from '@/apis/notification/notification';
import { FEATURES } from '@/constants/features';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import usePublicViewer from '@/hooks/auth/usePublicViewer';
import { useCoreMutation, useCoreQuery } from '@/hooks/customQuery';
import type { TNotification } from '@/types/notification/TNotification';

export function useNotifications() {
  const { isGuest } = usePublicViewer();
  // 앱으로 돌아왔을 때 새 알림 점이 바로 보이게 다시 받는다.
  return useCoreQuery(QUERY_KEYS.GET_NOTIFICATIONS, getNotifications, {
    enabled: FEATURES.PWA && !isGuest,
    refetchOnWindowFocus: true,
  });
}

/** id를 주면 한 건, null이면 모두 읽음 */
export function useReadNotification() {
  const queryClient = useQueryClient();
  const queryKey = QUERY_KEYS.GET_NOTIFICATIONS;
  const { mutate } = useCoreMutation(
    (id: number | null) => (id === null ? postAllNotificationsRead() : postNotificationRead(id)),
    {
      onMutate: async (id) => {
        await queryClient.cancelQueries({ queryKey });
        queryClient.setQueryData<TNotification[]>(queryKey, (items) =>
          items?.map((item) => (id === null || item.id === id ? { ...item, read: true } : item)),
        );
      },
      // 읽음 표시는 보조 기능이라 실패해도 토스트로 방해하지 않는다.
      onError: () => undefined,
      onSettled: () => void queryClient.invalidateQueries({ queryKey }),
    },
  );
  return mutate;
}
