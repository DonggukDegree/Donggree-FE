/**
 * [알림 > 설정] 켜고 끈 알림을 이 브라우저에 기억한다.
 * 서버에 알림 발송과 저장 API가 생기면 회원별 설정으로 옮긴다.
 * 광고성 정보와 야간 수신은 회원이 직접 켜야 하므로 처음에는 꺼 둔다.
 */
import { NOTIFICATION_TOPICS, type TNotificationTopic } from '@/constants/notification';

export type TNotificationSettings = { enabled: boolean } & Record<TNotificationTopic, boolean>;

const STORAGE_KEY = 'donggree.notifications';

export const DEFAULT_NOTIFICATION_SETTINGS: TNotificationSettings = {
  enabled: true,
  schedule: true,
  report: true,
  club: true,
  map: true,
  game: true,
  point: true,
  notice: true,
  marketing: false,
  night: false,
};

/** 저장된 값 중 아는 항목의 참, 거짓만 받아들이고 나머지는 기본값으로 채운다. */
export const parseNotificationSettings = (saved: string | null): TNotificationSettings => {
  const settings = { ...DEFAULT_NOTIFICATION_SETTINGS };
  try {
    const parsed: unknown = JSON.parse(saved ?? '{}');
    if (typeof parsed !== 'object' || parsed === null) return settings;
    const values = parsed as Record<string, unknown>;
    for (const key of ['enabled', ...NOTIFICATION_TOPICS] as const) {
      const value = values[key];
      if (typeof value === 'boolean') settings[key] = value;
    }
  } catch {
    // 깨진 값은 버리고 기본값을 쓴다.
  }
  return settings;
};

export const readNotificationSettings = () => {
  try {
    return parseNotificationSettings(localStorage.getItem(STORAGE_KEY));
  } catch {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
};

export const saveNotificationSettings = (settings: TNotificationSettings) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // 저장이 막힌 브라우저에서는 이번 방문에만 적용한다.
  }
};
