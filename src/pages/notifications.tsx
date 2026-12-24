/** [알림] 받은 알림 목록 (/notifications). 열면 모두 읽음으로 바뀌고, 누르면 관련 화면으로 간다. 한 건씩 밀어서 지우거나 모두 지울 수 있다. */
import { useState } from 'react';
import { Link } from 'react-router-dom';

import Loading from '@/components/common/feedback/loading';
import Button from '@/components/common/inputs/button';
import PageIcon from '@/components/common/pageIcon';
import NotificationRow from '@/components/notification/notificationRow';
import type { TNotificationTopic } from '@/constants/notification';
import {
  useDeleteNotification,
  useNotifications,
  useReadAllNotifications,
} from '@/hooks/notification/useNotifications';
import { useModalStore } from '@/stores/modalStore';
import type { TNotification } from '@/types/notification/TNotification';
import { trackEvent } from '@/utils/analytics/analytics';
import { describeNotificationTime } from '@/utils/notification/notification';

const toKind = (item: TNotification) => item.topic.toLowerCase() as TNotificationTopic;

const ACTION_CLASS =
  'flex min-h-10 items-center rounded-xl border border-coolgray-20 bg-white px-3.5 text-button-s text-coolgray-90';

export default function Notifications() {
  const { data, isPending, isError, refetch } = useNotifications();
  useReadAllNotifications(data);
  const { mutate: remove } = useDeleteNotification();
  const openConfirm = useModalStore((state) => state.openConfirm);
  const [now] = useState(() => Date.now());
  const notifications = (data ?? []).map((item) => ({ ...item, ...describeNotificationTime(item.createdAt, now) }));
  const groups = [
    { title: '오늘', items: notifications.filter((item) => item.isToday) },
    { title: '지난 알림', items: notifications.filter((item) => !item.isToday) },
  ].filter((group) => group.items.length > 0);

  const open = (item: TNotification) =>
    trackEvent('notification_open', { notification_topic: toKind(item), notification_from: 'list' });

  const removeAll = () =>
    openConfirm({
      title: '알림을 모두 지울까요?',
      action: '지운 알림은 다시 볼 수 없어요',
      confirmText: '전체 삭제',
      confirmVariant: 'alert',
      onConfirm: () => remove(null),
    });

  return (
    <div className="page-body flex max-w-160! flex-1 flex-col">
      <div className="flex items-center justify-between gap-3">
        <div className="page-heading page-heading-below flex flex-col">
          <h1 className="text-coolgray-90">
            <PageIcon name="notifications" />
            알림
          </h1>
        </div>
        <div className="flex shrink-0 gap-2">
          {notifications.length > 0 && (
            <button type="button" onClick={removeAll} className={`${ACTION_CLASS} cursor-pointer`}>
              전체 삭제
            </button>
          )}
          <Link to="/my-page/notifications" className={ACTION_CLASS}>
            알림 설정
          </Link>
        </div>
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
        <div className="flex flex-col items-center flex-1 justify-center gap-3 py-10 text-center">
          <PageIcon name="master" className="h-32 w-32" />
          <p className="text-body-m text-coolgray-90">아직 받은 알림이 없어요</p>
        </div>
      )}
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title} className="flex flex-col gap-2.5">
          <h2 className="px-1 text-heading-6 text-coolgray-90">{group.title}</h2>
          <ul className="surface divide-y divide-coolgray-10 p-0!">
            {group.items.map((item) => (
              <NotificationRow
                key={item.id}
                topic={toKind(item)}
                title={item.title}
                timeLabel={item.label}
                link={item.link}
                onOpen={() => open(item)}
                onDelete={() => remove(item.id)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
