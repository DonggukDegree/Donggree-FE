/** [알림] 받은 알림 목록 (/notifications). 누르면 관련 화면으로 가고 읽음으로 바뀐다. */
import { Link } from 'react-router-dom';

import PageIcon from '@/components/common/pageIcon';
import { NOTIFICATION_ICONS } from '@/constants/notification';
import { type TNotification, useNotificationStore } from '@/stores/notificationStore';
import { trackEvent } from '@/utils/analytics/analytics';

export default function Notifications() {
  const { notifications, markRead, markAllRead } = useNotificationStore();
  const groups = [
    { title: '오늘', items: notifications.filter((item) => item.isToday) },
    { title: '지난 알림', items: notifications.filter((item) => !item.isToday) },
  ].filter((group) => group.items.length > 0);

  const open = (item: TNotification) => {
    trackEvent('notification_open', { notification_topic: item.kind });
    markRead(item.id);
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

      {groups.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <PageIcon name="master" className="h-28 w-28" />
          <p className="text-body-m text-coolgray-90">아직 받은 알림이 없어요</p>
        </div>
      )}
      {groups.map((group, index) => (
        <section key={group.title} aria-label={group.title} className="flex flex-col gap-2.5">
          <div className="flex min-h-8 items-center justify-between px-1">
            <h2 className="text-heading-6 text-coolgray-90">{group.title}</h2>
            {index === 0 && notifications.some((item) => !item.isRead) && (
              <button
                type="button"
                onClick={markAllRead}
                className="min-h-8 cursor-pointer text-body-s text-primary-90"
              >
                모두 읽음
              </button>
            )}
          </div>
          <ul className="surface divide-y divide-coolgray-10 px-4">
            {group.items.map((item) => (
              <li key={item.id}>
                <Link to={item.to} onClick={() => open(item)} className="flex items-center gap-3 py-3.5">
                  <PageIcon name={NOTIFICATION_ICONS[item.kind]} className="h-11 w-11 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-[15px] leading-5.5 break-keep text-coolgray-90 ${item.isRead ? '' : 'font-medium'}`}
                    >
                      {item.title}
                    </span>
                    <span className="text-[13px] leading-5 text-coolgray-60">{item.time}</span>
                  </span>
                  {!item.isRead && (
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
