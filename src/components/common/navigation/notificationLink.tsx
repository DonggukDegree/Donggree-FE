/** [공용] 알림 목록으로 가는 종 버튼. 모바일 오른쪽 위와 PC 상단 메뉴가 함께 쓰고, 읽지 않은 알림이 있으면 점을 찍는다. */
import type { ComponentProps } from 'react';
import { Link } from 'react-router-dom';

import { useNotifications } from '@/hooks/notification/useNotifications';
import { trackEvent } from '@/utils/analytics/analytics';

export default function NotificationLink(props: Omit<ComponentProps<typeof Link>, 'to' | 'children'>) {
  const { data: notifications } = useNotifications();
  const hasUnread = notifications?.some((item) => !item.read) ?? false;
  return (
    <Link
      {...props}
      to="/notifications"
      aria-label={hasUnread ? '알림, 읽지 않은 알림 있음' : '알림'}
      onClick={() => trackEvent('notification_click')}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-5.75 w-5.75 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10zM10 20a2.2 2.2 0 0 0 4 0" />
        {hasUnread && <circle cx="18.5" cy="5.5" r="3.5" stroke="none" fill="var(--color-alert)" />}
      </svg>
    </Link>
  );
}
