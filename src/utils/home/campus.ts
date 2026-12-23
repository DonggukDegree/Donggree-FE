/** [새 홈] 캠퍼스 카드에 쓸 문구 */
import type { TCafeteria, TWeather } from '@/types/campus/TCampus';

const SKY_TEXT: Record<TWeather['sky'], string> = {
  CLEAR: '맑아요',
  CLOUDY: '구름이 많아요',
  FOG: '안개가 껴요',
  RAIN: '우산을 챙기세요',
  SNOW: '눈길을 조심하세요',
  THUNDER: '우산을 챙기세요',
};

const UMBRELLA_RAIN_CHANCE = 60;

/** 비와 눈을 먼저, 그다음 기온에 맞는 준비물, 특별한 일이 없으면 하늘 상태 */
export const getWeatherTip = ({ sky, rainChance, highest, lowest }: TWeather) => {
  if (sky === 'SNOW' || sky === 'RAIN' || sky === 'THUNDER') return SKY_TEXT[sky];
  if (rainChance >= UMBRELLA_RAIN_CHANCE) return SKY_TEXT.RAIN;
  if (lowest <= 0) return '두꺼운 외투를 챙기세요';
  if (highest >= 30) return '물을 자주 마시세요';
  return SKY_TEXT[sky];
};

/** 처음 보여 줄 식당. 오늘 메뉴가 있는 첫 식당이고, 없으면 첫 식당이다. */
export const getDefaultCafeteria = (cafeterias: TCafeteria[]) =>
  cafeterias.find(({ meals }) => meals && meals.length > 0) ?? cafeterias[0];
