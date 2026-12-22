/** [마이페이지 > 알림 설정] 알림 전체와 종류별 켜기, 끄기 (/my-page/notifications) */
import { useState } from 'react';

import Toggle from '@/components/common/inputs/toggle';
import PageIcon from '@/components/common/pageIcon';
import { NOTIFICATION_GROUPS } from '@/constants/notification';
import { trackEvent } from '@/utils/analytics/analytics';
import {
  readNotificationSettings,
  saveNotificationSettings,
  type TNotificationSettings,
} from '@/utils/notification/notificationSettings';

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

export default function NotificationSettings() {
  const [settings, setSettings] = useState(readNotificationSettings);
  const change = (key: keyof TNotificationSettings, isOn: boolean) => {
    const next = { ...settings, [key]: isOn };
    trackEvent('notification_setting_change', {
      notification_topic: key === 'enabled' ? 'all' : key,
      notification_on: isOn,
    });
    saveNotificationSettings(next);
    setSettings(next);
  };

  return (
    <div className="page-body flex max-w-160! flex-col">
      <div className="page-heading flex flex-col">
        <h1 className="text-coolgray-90">
          <PageIcon name="my-page" />
          알림 설정
        </h1>
      </div>
      <div className="surface px-5">
        <ToggleRow label="알림 받기" checked={settings.enabled} onChange={(isOn) => change('enabled', isOn)} />
      </div>
      {settings.enabled &&
        NOTIFICATION_GROUPS.map((group) => (
          <section key={group.title} aria-label={group.title} className="flex flex-col gap-2.5">
            <h2 className="px-1 text-heading-6 text-coolgray-90">{group.title}</h2>
            <div className="surface divide-y divide-coolgray-10 px-5">
              {group.topics.map(({ topic, label }) => (
                <ToggleRow
                  key={topic}
                  label={label}
                  checked={settings[topic]}
                  onChange={(isOn) => change(topic, isOn)}
                />
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
