/** [알림] 시각 표시와 기기 알림 주소 해석 검증 */
import { expect, it } from 'vitest';

import { describeNotificationTime, getPushMessagePath, parsePushOpen } from '@/utils/notification/notification';

it('한국 시간 기준으로 오늘은 시각, 그 전은 지난 날수', () => {
  const now = Date.parse('2026-12-23T00:30:00+09:00');
  expect(describeNotificationTime('2026-12-23T00:05:00', now)).toEqual({ isToday: true, label: '오전 12:05' });
  expect(describeNotificationTime('2026-12-22T23:59:00', now)).toEqual({ isToday: false, label: '어제' });
  expect(describeNotificationTime('2026-12-20T10:00:00.123', now).label).toBe('3일 전');
  expect(describeNotificationTime('2026-12-01T10:00:00', now).label).toBe('12월 1일');
  expect(describeNotificationTime('broken', now)).toEqual({ isToday: false, label: '' });
  const noon = Date.parse('2026-12-23T18:00:00+09:00');
  expect(describeNotificationTime('2026-12-23T12:07:00', noon).label).toBe('오후 12:07');
});

it('기기 알림으로 연 주소에서 번호와 종류를 꺼내고 나머지 값은 남김', () => {
  expect(parsePushOpen('/clubs/1', '?sort=NEW&push=12-club')).toEqual({
    path: '/clubs/1?sort=NEW',
    id: 12,
    topic: 'club',
  });
  expect(parsePushOpen('/', '?push=<script>')).toEqual({ path: '/', id: null, topic: null });
  expect(parsePushOpen('/', '?push=3-night')).toEqual({ path: '/', id: 3, topic: null });
  expect(parsePushOpen('/clubs', '?sort=NEW')).toBeNull();
});

it('서비스 워커가 보낸 값은 동그리 안의 경로만 연다', () => {
  const message = (path: unknown) => getPushMessagePath({ type: 'open-notification', path });
  expect(message('/clubs/1?push=1-club')).toBe('/clubs/1?push=1-club');
  for (const path of ['//evil.example', '/\\evil.example', 'https://evil.example', 1]) expect(message(path)).toBeNull();
  expect(getPushMessagePath(null)).toBeNull();
  expect(getPushMessagePath({ type: 'other', path: '/' })).toBeNull();
});
