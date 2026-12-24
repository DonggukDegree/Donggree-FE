/**
 * [알림 > 기기 알림] 앱 전체에서 한 번
 * 기기 알림을 눌러 들어오면 읽음으로 바꾸고 기록한다. 켜 둔 화면이 있으면 새로 열지 않고 그 화면에서 이동한다.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import type { Location } from 'react-router-dom';

import { postNotificationRead } from '@/apis/notification/notification';
import { FEATURES } from '@/constants/features';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { router } from '@/routes';
import { hasSessionHint, useAuthStore } from '@/stores/authStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { getPushMessagePath, parsePushOpen } from '@/utils/notification/notification';
import { syncPush } from '@/utils/notification/pushSubscription';

export default function usePushOpen() {
  const queryClient = useQueryClient();
  // 주소를 정리하는 동안 라우터가 같은 위치를 다시 알려도 한 번만 처리한다.
  const handled = useRef<Location | null>(null);
  const isLoggedIn = useAuthStore((state) => state.accessToken !== null);

  useEffect(() => {
    if (FEATURES.PWA && isLoggedIn) void syncPush();
  }, [isLoggedIn]);

  useEffect(() => {
    if (!FEATURES.PWA) return;
    const handleOpen = async (location: Location) => {
      const opened = parsePushOpen(location.pathname, location.search);
      if (!opened || handled.current === location) return;
      handled.current = location;
      // 새로고침이나 공유로 같은 알림을 다시 연 것처럼 기록되지 않게 주소에서 지운다.
      void router.navigate(opened.path, { replace: true });
      if (opened.topic)
        trackEvent('notification_open', { notification_topic: opened.topic, notification_from: 'push' });
      if (opened.id === null || !hasSessionHint()) return;
      try {
        await postNotificationRead(opened.id);
        await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.GET_NOTIFICATIONS });
      } catch {
        // 읽음 표시에 실패해도 화면은 그대로 쓴다.
      }
    };
    void handleOpen(router.state.location);
    const unsubscribe = router.subscribe((state) => void handleOpen(state.location));

    const handleMessage = (event: MessageEvent) => {
      const path = getPushMessagePath(event.data);
      if (path) void router.navigate(path);
    };
    navigator.serviceWorker?.addEventListener('message', handleMessage);
    return () => {
      unsubscribe();
      navigator.serviceWorker?.removeEventListener('message', handleMessage);
    };
  }, [queryClient]);
}
