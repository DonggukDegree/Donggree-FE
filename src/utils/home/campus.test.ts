/** [새 홈] 캠퍼스 카드 문구 검증 */
import { expect, it } from 'vitest';

import type { TCafeteria, TWeather } from '@/types/campus/TCampus';
import { getDefaultCafeteria, getWeatherTip } from '@/utils/home/campus';

const weather = (values: Partial<TWeather>): TWeather => ({
  temperature: 15,
  highest: 20,
  lowest: 10,
  rainChance: 0,
  sky: 'CLEAR',
  ...values,
});

it('비와 눈 안내를 기온 안내보다 먼저 보여 줌', () => {
  expect(getWeatherTip(weather({ sky: 'SNOW', lowest: -5 }))).toBe('눈길을 조심하세요');
  expect(getWeatherTip(weather({ rainChance: 60, lowest: -5 }))).toBe('우산을 챙기세요');
  expect(getWeatherTip(weather({ lowest: 0 }))).toBe('두꺼운 외투를 챙기세요');
  expect(getWeatherTip(weather({ highest: 31 }))).toBe('물을 자주 마시세요');
  expect(getWeatherTip(weather({ sky: 'CLOUDY' }))).toBe('구름이 많아요');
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
