/**
 * [전역 상태] 받은 알림과 읽음 표시
 * 아직 알림 API가 없어 VITE_HOME_EXAMPLE이 true일 때만 예시를 보이고, 그 밖에는 빈 목록이다.
 */
import { create } from 'zustand';

import type { TNotificationKind } from '@/constants/notification';

export type TNotification = {
  id: number;
  kind: TNotificationKind;
  title: string;
  time: string;
  isToday: boolean;
  to: string;
  isRead: boolean;
};

const EXAMPLES: TNotification[] = [
  {
    id: 1,
    kind: 'schedule',
    title: '1학기 수강신청이 12일 남았어요',
    time: '오전 9:00',
    isToday: true,
    to: '/roadmap',
    isRead: false,
  },
  {
    id: 2,
    kind: 'club',
    title: '찜한 밴드 소리 모집이 내일 끝나요',
    time: '오전 8:30',
    isToday: true,
    to: '/clubs/1',
    isRead: false,
  },
  {
    id: 3,
    kind: 'game',
    title: '정각원에 새 사건이 도착했어요',
    time: '오전 8:00',
    isToday: true,
    to: '/mystery',
    isRead: true,
  },
  {
    id: 4,
    kind: 'point',
    title: '울타리치기를 완성해 50P를 받았어요',
    time: '어제',
    isToday: false,
    to: '/my-page/points',
    isRead: true,
  },
  {
    id: 5,
    kind: 'report',
    title: '졸업까지 42학점 남았어요',
    time: '3일 전',
    isToday: false,
    to: '/graduation',
    isRead: true,
  },
];

interface INotificationState {
  notifications: TNotification[];
  markRead: (id: number) => void;
  markAllRead: () => void;
}

export const useNotificationStore = create<INotificationState>((set) => ({
  notifications: import.meta.env.VITE_HOME_EXAMPLE === 'true' ? EXAMPLES : [],
  markRead: (id) =>
    set(({ notifications }) => ({
      notifications: notifications.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
    })),
  markAllRead: () =>
    set(({ notifications }) => ({ notifications: notifications.map((item) => ({ ...item, isRead: true })) })),
}));
