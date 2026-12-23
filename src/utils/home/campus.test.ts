/** [새 홈] 캠퍼스 카드 문구 검증 */
import { expect, it } from 'vitest';

import type { TWeather } from '@/types/campus/TCampus';
import { getDustStatus, getOutfit, getSeatLevel, getSkyText } from '@/utils/home/campus';

const weather = (values: Partial<TWeather>): TWeather => ({
  temperature: 15,
  highest: 20,
  lowest: 10,
  rainChance: 0,
  sky: 'CLEAR',
  ...values,
});

it('비 올 가능성이 높으면 우산을, 아니면 하늘 상태를 보여 줌', () => {
  expect(getSkyText(weather({ sky: 'SNOW', rainChance: 90 }))).toBe('눈길을 조심하세요');
  expect(getSkyText(weather({ rainChance: 60 }))).toBe('우산을 챙기세요');
  expect(getSkyText(weather({ sky: 'CLOUDY' }))).toBe('구름이 많아요');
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

it('나쁨부터 마스크가 필요하다고 알림', () => {
  expect(getDustStatus({ pm10: 42, pm25: 32, grade: 'NORMAL' })).toEqual({ text: '보통', isBad: false });
  expect(getDustStatus({ pm10: 90, pm25: null, grade: 'BAD' })).toEqual({ text: '나쁨', isBad: true });
});
