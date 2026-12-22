import type { TCommonResponse } from '@/types/common';

// 서버의 알림 종류. night는 받는 시간, all은 전체 스위치라 받은 알림에는 오지 않는다.
export type TServerNotificationTopic =
  | 'ALL'
  | 'SCHEDULE'
  | 'REPORT'
  | 'CLUB'
  | 'MAP'
  | 'GAME'
  | 'POINT'
  | 'NOTICE'
  | 'MARKETING'
  | 'NIGHT';

export type TNotification = {
  id: number;
  topic: Exclude<TServerNotificationTopic, 'ALL' | 'NIGHT'>;
  title: string;
  link: string; // 동그리 안의 경로
  read: boolean;
  createdAt: string; // 한국 시각, 시간대 표시 없음
};

// GET /api/notifications. 최신순 최대 50건
export type TGetNotificationsResponse = TCommonResponse<{ notifications: TNotification[] }>;

// GET /api/notifications/settings, PUT /api/notifications/settings/{topic}
export type TNotificationSettings = Record<TServerNotificationTopic, boolean>;
export type TNotificationSettingsResponse = TCommonResponse<{ settings: TNotificationSettings }>;

// GET /api/notifications/push-key. 서버에 웹 푸시가 설정되지 않았으면 null
export type TGetPushKeyResponse = TCommonResponse<{ publicKey: string | null }>;

// PUT /api/notifications/subscriptions
export type TPushSubscriptionRequest = { endpoint: string; p256dh: string; auth: string };
