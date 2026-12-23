/** [새 홈] 캠퍼스 카드에 쓸 문구 */
import type { TFineDust, TWeather } from '@/types/campus/TCampus';

const SKY_TEXT: Record<TWeather['sky'], string> = {
  CLEAR: '맑아요',
  CLOUDY: '구름이 많아요',
  FOG: '안개가 껴요',
  RAIN: '비가 와요',
  SNOW: '눈이 와요',
  THUNDER: '천둥 번개가 쳐요',
};

const DUST_TEXT: Record<TFineDust['grade'], string> = {
  GOOD: '좋음',
  NORMAL: '보통',
  BAD: '나쁨',
  VERY_BAD: '매우나쁨',
};

/** 미세먼지 등급 이름과, 붉게 알릴 만큼 나쁜지 */
export const getDustStatus = ({ grade }: TFineDust) => ({
  text: DUST_TEXT[grade],
  isBad: grade === 'BAD' || grade === 'VERY_BAD',
});

const formatHour = (hour: number) =>
  hour === 0 ? '자정' : hour === 12 ? '낮 12시' : hour < 12 ? `오전 ${hour}시` : `오후 ${hour - 12}시`;

/** 오늘 남은 시간의 비나 눈 예보. 이미 시작할 시간이면 지금이라고 적는다. */
export const getRainNotice = ({ rain }: TWeather, currentHour: number) => {
  if (!rain) return null;
  const when = rain.startHour <= currentHour ? '지금' : `${formatHour(rain.startHour)}부터`;
  return `${when} ${rain.snow ? '눈' : '비'} 소식\n우산 챙기세요`;
};

const STRONG_GUST = 15; // m/s

/** 오늘 남은 시간에 바람이 강하게 부는지 */
export const isWindy = ({ maxGust }: TWeather) => maxGust >= STRONG_GUST;

/** 지금 하늘 상태 */
export const getSkyText = ({ sky }: TWeather) => SKY_TEXT[sky];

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
