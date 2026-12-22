/** [알림] 받은 시각 표시와 기기 알림을 눌러 연 주소 해석 */
import { NOTIFICATION_TOPICS, type TNotificationKind } from '@/constants/notification';

const DAY_MS = 24 * 60 * 60 * 1000;
const KOREA_OFFSET_MS = 9 * 60 * 60 * 1000;
const koreaDay = (time: number) => Math.floor((time + KOREA_OFFSET_MS) / DAY_MS);

/** 서버가 주는 한국 시각(시간대 표시 없음)을 오늘은 시각, 그 전은 며칠 전으로 바꾼다. 기기 시간대와 상관없이 같다. */
export const describeNotificationTime = (createdAt: string, now: number) => {
  const time = Date.parse(`${createdAt}+09:00`);
  if (Number.isNaN(time)) return { isToday: false, label: '' };
  const days = Math.max(0, koreaDay(now) - koreaDay(time));
  const local = new Date(time + KOREA_OFFSET_MS);
  if (days === 0) {
    const hour = local.getUTCHours();
    const minute = String(local.getUTCMinutes()).padStart(2, '0');
    return { isToday: true, label: `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${minute}` };
  }
  if (days === 1) return { isToday: false, label: '어제' };
  return {
    isToday: false,
    label: days < 7 ? `${days}일 전` : `${local.getUTCMonth() + 1}월 ${local.getUTCDate()}일`,
  };
};

// 기기 알림(public/sw.js)이 주소에 붙이는 값. 예: push=12-club
const PUSH_PARAM = 'push';

/** 기기 알림으로 연 주소면 알림 번호와 종류, 값을 뺀 주소를 준다. */
export const parsePushOpen = (pathname: string, search: string) => {
  const params = new URLSearchParams(search);
  const value = params.get(PUSH_PARAM);
  if (value === null) return null;
  params.delete(PUSH_PARAM);
  const query = params.toString();
  const path = `${pathname}${query ? `?${query}` : ''}`;
  const match = /^([1-9]\d{0,17})-([a-z]+)$/.exec(value);
  if (!match) return { path, id: null, topic: null };
  const topic = NOTIFICATION_TOPICS.find((item): item is TNotificationKind => item === match[2] && item !== 'night');
  return { path, id: Number(match[1]), topic: topic ?? null };
};

/** 서비스 워커가 보낸 값 중 동그리 안의 경로만 받는다. */
export const getPushMessagePath = (data: unknown): string | null => {
  if (typeof data !== 'object' || data === null) return null;
  const { type, path } = data as Record<string, unknown>;
  return type === 'open-notification' && typeof path === 'string' && /^\/(?![/\\])/.test(path) ? path : null;
};
