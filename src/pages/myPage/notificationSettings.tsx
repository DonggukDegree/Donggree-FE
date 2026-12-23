/**
 * [마이페이지 > 알림 설정] 기기 알림과 종류별 켜기, 끄기 (/my-page/notifications)
 * "알림 받기"는 이 기기에서 실제로 받을 수 있을 때만 켜진 것으로 보인다. 아이폰은 홈 화면에 추가한 뒤에만 켤 수 있어 추가 안내를 띄운다.
 */
import { toast } from 'sonner';

import Loading from '@/components/common/feedback/loading';
import Button from '@/components/common/inputs/button';
import Toggle from '@/components/common/inputs/toggle';
import PageIcon from '@/components/common/pageIcon';
import { NOTIFICATION_GROUPS, type TNotificationTopic } from '@/constants/notification';
import {
  useChangeNotificationSetting,
  useDevicePush,
  useNotificationSettings,
  useTogglePush,
} from '@/hooks/notification/useNotificationSettings';
import { useInstallMethod } from '@/stores/installStore';
import { useModalStore } from '@/stores/modalStore';
import type { TServerNotificationTopic } from '@/types/notification/TNotification';
import { trackEvent } from '@/utils/analytics/analytics';
import { isPushSupported } from '@/utils/notification/pushSubscription';

interface IToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleRow = ({ label, checked, onChange }: IToggleRowProps) => (
  <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 text-[15px] text-coolgray-90">
    {label}
    <Toggle checked={checked} onChange={onChange} />
  </label>
);

const toServerTopic = (topic: TNotificationTopic) => topic.toUpperCase() as TServerNotificationTopic;

export default function NotificationSettings() {
  const { data: settings, isError, refetch } = useNotificationSettings();
  const { data: isDeviceOn = false } = useDevicePush();
  const { mutate: change } = useChangeNotificationSetting();
  const { mutate: togglePush, isPending: isTogglingPush } = useTogglePush();
  const installMethod = useInstallMethod();
  const openInstall = useModalStore((state) => state.openInstall);

  const changePush = (isOn: boolean) => {
    if (isTogglingPush) return;
    if (isOn && !isPushSupported()) {
      if (installMethod) openInstall('notification');
      else toast.info('이 브라우저에서는 알림을 받을 수 없어요');
      return;
    }
    trackEvent('notification_setting_change', { notification_topic: 'all', notification_on: isOn });
    togglePush(isOn);
  };
  const changeTopic = (topic: TNotificationTopic, isOn: boolean) => {
    trackEvent('notification_setting_change', { notification_topic: topic, notification_on: isOn });
    change({ topic: toServerTopic(topic), isOn });
  };

  return (
    <div className="page-body flex max-w-160! flex-col">
      <div className="page-heading flex flex-col">
        <h1 className="text-coolgray-90">
          <PageIcon name="notifications" />
          알림 설정
        </h1>
      </div>
      {isError && (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <p className="text-body-m text-coolgray-90">알림 설정을 불러오지 못했어요</p>
          <Button variant="outlined" onClick={() => void refetch()}>
            다시 시도
          </Button>
        </div>
      )}
      {!settings && !isError && <Loading variant="inline" />}
      {settings && (
        <div className="surface px-5">
          <ToggleRow label="알림 받기" checked={settings.ALL && isDeviceOn} onChange={changePush} />
        </div>
      )}
      {settings?.ALL &&
        NOTIFICATION_GROUPS.map((group) => (
          <section key={group.title} aria-label={group.title} className="flex flex-col gap-2.5">
            <h2 className="px-1 text-heading-6 text-coolgray-90">{group.title}</h2>
            <div className="surface divide-y divide-coolgray-10 px-5">
              {group.topics.map(({ topic, label }) => (
                <ToggleRow
                  key={topic}
                  label={label}
                  checked={settings[toServerTopic(topic)]}
                  onChange={(isOn) => changeTopic(topic, isOn)}
                />
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
