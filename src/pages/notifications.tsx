/** [알림] 받은 알림 목록 (/notifications). 누르면 관련 화면으로 가고 읽음으로 바뀐다. */
import { useState } from 'react';
import { Link } from 'react-router-dom';

import Loading from '@/components/common/feedback/loading';
import Button from '@/components/common/inputs/button';
import PageIcon from '@/components/common/pageIcon';
import { NOTIFICATION_ICONS, type TNotificationKind } from '@/constants/notification';
import { useNotifications, useReadNotification } from '@/hooks/notification/useNotifications';
import type { TNotification } from '@/types/notification/TNotification';
import { trackEvent } from '@/utils/analytics/analytics';
import { describeNotificationTime } from '@/utils/notification/notification';

const toKind = (item: TNotification) => item.topic.toLowerCase() as TNotificationKind;

export default function Notifications() {
  const { data, isPending, isError, refetch } = useNotifications();
  const read = useReadNotification();
  const [now] = useState(() => Date.now());
  const notifications = (data ?? []).map((item) => ({ ...item, ...describeNotificationTime(item.createdAt, now) }));
  const groups = [
    { title: '오늘', items: notifications.filter((item) => item.isToday) },
    { title: '지난 알림', items: notifications.filter((item) => !item.isToday) },
  ].filter((group) => group.items.length > 0);

  const open = (item: TNotification) => {
    trackEvent('notification_open', { notification_topic: toKind(item), notification_from: 'list' });
    if (!item.read) read(item.id);
  };

  return (
    <div className="page-body flex max-w-160! flex-col">
      <div className="flex items-center justify-between gap-3">
        <div className="page-heading page-heading-below flex flex-col">
          <h1 className="text-coolgray-90">알림</h1>
        </div>
        <Link
          to="/my-page/notifications"
          className="flex min-h-10 shrink-0 items-center rounded-xl border border-coolgray-20 bg-white px-3.5 text-button-s text-coolgray-90"
        >
          알림 설정
        </Link>
      </div>

      {isPending && <Loading variant="inline" />}
      {isError && (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <p className="text-body-m text-coolgray-90">알림을 불러오지 못했어요</p>
          <Button variant="outlined" onClick={() => void refetch()}>
            다시 시도
          </Button>
        </div>
      )}
      {data?.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <PageIcon name="master" className="h-28 w-28" />
          <p className="text-body-m text-coolgray-90">아직 받은 알림이 없어요</p>
        </div>
      )}
      {groups.map((group, index) => (
        <section key={group.title} aria-label={group.title} className="flex flex-col gap-2.5">
          <div className="flex min-h-8 items-center justify-between px-1">
            <h2 className="text-heading-6 text-coolgray-90">{group.title}</h2>
            {index === 0 && notifications.some((item) => !item.read) && (
              <button
                type="button"
                onClick={() => read(null)}
                className="min-h-8 cursor-pointer text-body-s text-primary-90"
              >
                모두 읽음
              </button>
            )}
          </div>
          <ul className="surface divide-y divide-coolgray-10 px-4">
            {group.items.map((item) => (
              <li key={item.id}>
                <Link to={item.link} onClick={() => open(item)} className="flex items-center gap-3 py-3.5">
                  <PageIcon name={NOTIFICATION_ICONS[toKind(item)]} className="h-11 w-11 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-[15px] leading-5.5 break-keep text-coolgray-90 ${item.read ? '' : 'font-medium'}`}
                    >
                      {item.title}
                    </span>
                    <span className="text-[13px] leading-5 text-coolgray-60">{item.label}</span>
                  </span>
                  {!item.read && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-alert">
                      <span className="sr-only">읽지 않음</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
