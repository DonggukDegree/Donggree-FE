/** [알림 > 설정] 회원별 수신 설정과 이 기기의 알림 켜기, 끄기 */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getNotificationSettings, putNotificationSetting } from '@/apis/notification/notification';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreMutation, useCoreQuery } from '@/hooks/customQuery';
import type { TNotificationSettings, TServerNotificationTopic } from '@/types/notification/TNotification';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import {
  enablePush,
  isDeviceSubscribed,
  removeDeviceSubscription,
  type TPushResult,
} from '@/utils/notification/pushSubscription';

type TChange = { topic: TServerNotificationTopic; isOn: boolean };

export function useNotificationSettings() {
  return useCoreQuery(QUERY_KEYS.GET_NOTIFICATION_SETTINGS, getNotificationSettings);
}

/** 이 브라우저가 알림을 받는 상태인지. 서버가 아니라 브라우저에서 읽는다. */
export function useDevicePush() {
  return useQuery({ queryKey: QUERY_KEYS.DEVICE_PUSH, queryFn: isDeviceSubscribed, staleTime: 0 });
}

export function useChangeNotificationSetting() {
  const queryClient = useQueryClient();
  const queryKey = QUERY_KEYS.GET_NOTIFICATION_SETTINGS;
  return useCoreMutation(({ topic, isOn }: TChange) => putNotificationSetting(topic, isOn), {
    onMutate: async ({ topic, isOn }) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<TNotificationSettings>(
        queryKey,
        (settings) => settings && { ...settings, [topic]: isOn },
      );
    },
    onError: (error) => {
      trackErrorShown('mutation', error);
      toast.error(error.response?.data?.message ?? '알림 설정을 저장하지 못했어요. 다시 시도해 주세요.');
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey }),
  });
}

const PUSH_MESSAGES: Record<TPushResult, string> = {
  on: '이제 이 기기로 알림을 보내드려요',
  denied: '기기 설정에서 동그리 알림을 허용해 주세요',
  unavailable: '지금은 알림을 켤 수 없어요. 잠시 뒤 다시 시도해 주세요',
};

/** 켜기: 권한을 묻고 이 기기를 등록 / 끄기: 회원의 모든 알림을 끄고 이 기기 구독도 없앤다. */
export function useTogglePush() {
  const queryClient = useQueryClient();
  return useCoreMutation(
    async (isOn: boolean): Promise<TPushResult | null> => {
      if (isOn) return enablePush();
      await putNotificationSetting('ALL', false);
      await removeDeviceSubscription();
      return null;
    },
    {
      onSuccess: (result) => {
        if (result === 'on') toast.success(PUSH_MESSAGES.on);
        else if (result) toast.info(PUSH_MESSAGES[result]);
      },
      onError: () => toast.error(PUSH_MESSAGES.unavailable),
      onSettled: () =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.DEVICE_PUSH }),
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.GET_NOTIFICATION_SETTINGS }),
        ]),
    },
  );
}
