/** [알림 > 설정] 저장값 읽기와 기본값 검증 */
import { expect, it } from 'vitest';

import { DEFAULT_NOTIFICATION_SETTINGS, parseNotificationSettings } from '@/utils/notification/notificationSettings';

it('저장값이 없거나 깨지면 기본값, 광고와 야간은 꺼짐', () => {
  for (const saved of [null, '', '{', 'null', '[]', '1'])
    expect(parseNotificationSettings(saved)).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
  expect(DEFAULT_NOTIFICATION_SETTINGS).toMatchObject({ marketing: false, night: false });
});

it('아는 항목의 참, 거짓만 받아들임', () => {
  const settings = parseNotificationSettings('{"club":false,"marketing":"true","unknown":true}');
  expect(settings.club).toBe(false);
  expect(settings.marketing).toBe(false);
  expect(settings).not.toHaveProperty('unknown');
});
