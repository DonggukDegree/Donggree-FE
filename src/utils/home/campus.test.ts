/** [새 홈] 캠퍼스 카드 문구 검증 */
import { expect, it } from 'vitest';

import type { TCafeteria, TWeather } from '@/types/campus/TCampus';
import { getDefaultCafeteria, getOutfit, getSkyText } from '@/utils/home/campus';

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

it('쉬거나 식단을 모르는 식당을 건너뛰고 오늘 메뉴가 있는 식당을 먼저 보여 줌', () => {
  const cafeteria = (id: TCafeteria['id'], meals: TCafeteria['meals']): TCafeteria => ({
    id,
    name: id,
    sourceUrl: '',
    meals,
  });
  const open = cafeteria('DFLEX', [{ time: '중식', corner: '', price: '', menus: ['국수'] }]);
  expect(getDefaultCafeteria([cafeteria('SANGNOK_3', []), cafeteria('NAMSAN', null), open])).toBe(open);
  expect(getDefaultCafeteria([cafeteria('SANGNOK_3', [])])?.id).toBe('SANGNOK_3');
  expect(getDefaultCafeteria([])).toBeUndefined();
});
