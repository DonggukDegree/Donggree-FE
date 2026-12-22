/** [알림] 종류와 설정 묶음. 알림 목록, 설정 화면, GA가 같은 이름을 쓴다. */
import type { TPageIcon } from '@/components/common/pageIcon';

export const NOTIFICATION_TOPICS = [
  'schedule',
  'report',
  'club',
  'map',
  'game',
  'point',
  'notice',
  'marketing',
  'night',
] as const;
export type TNotificationTopic = (typeof NOTIFICATION_TOPICS)[number];
// 실제로 받는 알림의 종류. night는 받는 시간 설정이라 알림 종류가 아니다.
export type TNotificationKind = Exclude<TNotificationTopic, 'night'>;

export const NOTIFICATION_GROUPS: { title: string; topics: { topic: TNotificationTopic; label: string }[] }[] = [
  {
    title: '학업',
    topics: [
      { topic: 'schedule', label: '수강신청과 학사일정' },
      { topic: 'report', label: '졸업 리포트' },
    ],
  },
  {
    title: '캠퍼스 생활',
    topics: [
      { topic: 'club', label: '찜한 동아리 모집' },
      { topic: 'map', label: '동글맵 새 소식' },
      { topic: 'game', label: '오늘의 미니 게임' },
    ],
  },
  {
    title: '혜택과 소식',
    topics: [
      { topic: 'point', label: '포인트 적립' },
      { topic: 'notice', label: '서비스 공지' },
      { topic: 'marketing', label: '마케팅과 혜택 (선택)' },
      { topic: 'night', label: '밤 9시부터 아침 8시에도 받기' },
    ],
  },
];

export const NOTIFICATION_ICONS: Record<TNotificationKind, TPageIcon> = {
  schedule: 'academic-records',
  report: 'graduation',
  club: 'clubs',
  map: 'master',
  game: 'mini-games',
  point: 'my-page',
  notice: 'master',
  marketing: 'master',
};
