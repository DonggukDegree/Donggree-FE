/** [알림] 받은 알림 목록과 읽음. 목록을 보면 모두 읽음으로 바꾸고 서버 저장에 실패하면 목록을 다시 받아 맞춘다. */
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { getNotifications, postAllNotificationsRead } from '@/apis/notification/notification';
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

/** 알림 목록을 보고 있으면 받은 알림을 모두 읽음으로 바꾼다. */
export function useReadAllNotifications(notifications: TNotification[] | undefined) {
  const queryClient = useQueryClient();
  const queryKey = QUERY_KEYS.GET_NOTIFICATIONS;
  const { mutate } = useCoreMutation(postAllNotificationsRead, {
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<TNotification[]>(queryKey, (items) => items?.map((item) => ({ ...item, read: true })));
    },
    // 읽음 표시는 보조 기능이라 실패해도 토스트로 방해하지 않는다.
    onError: () => undefined,
    onSettled: () => void queryClient.invalidateQueries({ queryKey }),
  });

  const newestUnreadId = Math.max(0, ...(notifications ?? []).filter((item) => !item.read).map((item) => item.id));
  // 저장에 실패해 읽지 않음으로 돌아와도 같은 알림으로 요청을 되풀이하지 않는다.
  const requestedId = useRef(0);
  useEffect(() => {
    if (newestUnreadId <= requestedId.current) return;
    requestedId.current = newestUnreadId;
    mutate(undefined);
  }, [newestUnreadId, mutate]);
}
