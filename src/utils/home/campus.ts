/** [새 홈] 캠퍼스 카드에 쓸 문구 */
import type { TFineDust, TWeather } from '@/types/campus/TCampus';

const SKY_TEXT: Record<TWeather['sky'], string> = {
  CLEAR: '맑아요',
  CLOUDY: '구름이 많아요',
  FOG: '안개가 껴요',
  RAIN: '우산을 챙기세요',
  SNOW: '눈길을 조심하세요',
  THUNDER: '우산을 챙기세요',
};

const UMBRELLA_RAIN_CHANCE = 60;

const DUST_TEXT: Record<TFineDust['grade'], string> = {
  GOOD: '좋음',
  NORMAL: '보통',
  BAD: '나쁨',
  VERY_BAD: '매우나쁨',
};

/** 미세먼지 등급 이름과, 마스크가 필요한지 */
export const getDustStatus = ({ grade }: TFineDust) => ({
  text: DUST_TEXT[grade],
  isBad: grade === 'BAD' || grade === 'VERY_BAD',
});

/** 하늘 상태. 비가 올 가능성이 높으면 우산을 먼저 알린다. */
export const getSkyText = ({ sky, rainChance }: TWeather) =>
  sky !== 'SNOW' && rainChance >= UMBRELLA_RAIN_CHANCE ? SKY_TEXT.RAIN : SKY_TEXT[sky];

// 기온이 이 값 이상일 때의 옷차림. 위에서부터 처음 맞는 것을 쓴다.
const OUTFITS: readonly [number, string][] = [
  [28, '민소매나 반팔, 반바지'],
  [23, '반팔, 얇은 셔츠'],
  [20, '긴팔 티, 얇은 가디건'],
  [17, '맨투맨이나 얇은 니트'],
  [12, '자켓이나 가디건'],
  [9, '트렌치코트나 점퍼'],
  [5, '코트와 니트'],
];
const COLDEST_OUTFIT = '패딩과 목도리';

/** 낮에 나가 밤에 들어오는 날을 생각해 최고와 최저의 가운데 기온으로 고른다. */
export const getOutfit = ({ highest, lowest }: TWeather) => {
  const average = (highest + lowest) / 2;
  return OUTFITS.find(([minimum]) => average >= minimum)?.[1] ?? COLDEST_OUTFIT;
};

/** 남은 자리가 절반을 넘으면 넉넉함, 5분의 1 이하면 거의 참 */
export const getSeatLevel = (available: number, total: number) => {
  const ratio = total > 0 ? available / total : 0;
  return ratio > 0.5 ? 'enough' : ratio > 0.2 ? 'few' : 'scarce';
};
