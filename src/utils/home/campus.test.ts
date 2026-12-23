/** [새 홈] 캠퍼스 카드 문구 검증 */
import { expect, it } from 'vitest';

import type { TWeather } from '@/types/campus/TCampus';
import { getDustStatus, getOutfit, getRainNotice, getSeatLevel, isWindy } from '@/utils/home/campus';

const weather = (values: Partial<TWeather>): TWeather => ({
  temperature: 15,
  highest: 20,
  lowest: 10,
  sky: 'CLEAR',
  rain: null,
  maxGust: 4,
  ...values,
});

it('오늘 남은 비와 눈 예보를 시작 시각과 함께 알림', () => {
  expect(getRainNotice(weather({}), 9)).toBeNull();
  expect(getRainNotice(weather({ rain: { startHour: 15, snow: false } }), 9)).toBe(
    '오후 3시부터 비 소식\n우산 챙기세요',
  );
  expect(getRainNotice(weather({ rain: { startHour: 12, snow: true } }), 9)).toBe('낮 12시부터 눈 소식\n우산 챙기세요');
  expect(getRainNotice(weather({ rain: { startHour: 9, snow: false } }), 9)).toBe('지금 비 소식\n우산 챙기세요');
});

it('최고와 최저의 가운데 기온으로 옷차림을 고름', () => {
  expect(getOutfit(weather({ highest: 32, lowest: 24 }))).toBe('민소매나 반팔, 반바지');
  expect(getOutfit(weather({ highest: 20, lowest: 10 }))).toBe('자켓이나 가디건');
  expect(getOutfit(weather({ highest: 9, lowest: 1 }))).toBe('코트와 니트');
  expect(getOutfit(weather({ highest: 8, lowest: 1 }))).toBe('패딩과 목도리');
});

it('남은 자리 비율로 막대 색 단계를 고름', () => {
  expect(getSeatLevel(51, 100)).toBe('enough');
  expect(getSeatLevel(50, 100)).toBe('few');
  expect(getSeatLevel(20, 100)).toBe('scarce');
  expect(getSeatLevel(0, 0)).toBe('scarce');
});

it('나쁨부터 붉게 알림', () => {
  expect(getDustStatus({ pm10: 42, pm25: 32, grade: 'NORMAL' })).toEqual({ text: '보통', isBad: false });
  expect(getDustStatus({ pm10: 90, pm25: null, grade: 'BAD' })).toEqual({ text: '나쁨', isBad: true });
});

it('순간풍속이 초속 15m 이상이면 강한 바람으로 봄', () => {
  expect(isWindy(weather({ maxGust: 14 }))).toBe(false);
  expect(isWindy(weather({ maxGust: 15 }))).toBe(true);
});
