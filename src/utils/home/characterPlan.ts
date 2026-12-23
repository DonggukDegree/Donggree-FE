/**
 * [새 홈] 지금 캐릭터가 보여줄 장면 정하기
 * 특이 장면 하나(졸업, 날씨, 명절, 추리 성공)를 먼저, 이어서 시간표의 장면을 차례로 보여준다.
 */
import type { TReaction, TScene } from '@/constants/characterMotions';
import { type ISemesterDate, SEMESTER_DATES } from '@/constants/semesterDates';
import type { TAcademicEvent, TFineDust, TWeather } from '@/types/campus/TCampus';
import { getDustStatus, isWindy } from '@/utils/home/campus';

// 시간표에는 한 번만 재생하는 '일어나기'도 들어간다.
export type TPlanScene = TScene | Extract<TReaction, 'wake'>;

export interface ICharacterPlan {
  slot: string; // 시간대를 구분하는 값. 인사와 이어 보기를 시간대마다 따로 센다
  isAsleep: boolean;
  special: TPlanScene | null;
  scenes: readonly TPlanScene[];
}

interface ISlot {
  start: number;
  term: readonly TPlanScene[]; // 학기 중 평일
  rest: readonly TPlanScene[]; // 주말과 방학
  exam: readonly TPlanScene[];
}

const MEAL = ['hungry', 'eat', 'full'] as const;
const SLEEP_START = 1;
const TIMETABLE: readonly ISlot[] = [
  { start: SLEEP_START, term: ['sleep'], rest: ['sleep'], exam: ['sleep'] },
  { start: 6, term: ['wake', 'go-school'], rest: ['sleep'], exam: ['wake', 'study'] },
  { start: 9, term: ['study', 'laptop'], rest: ['wake', 'music'], exam: ['study', 'laptop'] },
  { start: 11, term: MEAL, rest: MEAL, exam: MEAL },
  {
    start: 14,
    term: ['laptop', 'doze-study', 'tea'],
    rest: ['shortform', 'tea'],
    exam: ['laptop', 'doze-study', 'study'],
  },
  { start: 17, term: ['hungry', 'eat', 'music'], rest: ['hungry', 'eat', 'music'], exam: ['hungry', 'eat', 'laptop'] },
  { start: 19, term: ['lantern-walk', 'music'], rest: ['lantern-walk', 'music'], exam: ['study', 'tea'] },
  { start: 21, term: ['diary', 'meditate'], rest: ['diary', 'meditate'], exam: ['laptop', 'meditate'] },
  { start: 23, term: ['shortform', 'sleepy'], rest: ['shortform', 'sleepy'], exam: ['study', 'doze-study'] },
];

const NOON = 12;
const HOT = 33; // 폭염주의보 기준(최고 기온)
const COLD = -10;
const GRADUATION_DAYS = 14;
const EXAM_DAYS = 7;
const LUNAR_HOLIDAYS = ['1/1', '4/8', '8/15']; // 설날, 부처님오신날, 추석

const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);
const addDays = (date: string, days: number) =>
  new Date(toTime(date) + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** 음력을 지원하지 않는 브라우저에서는 양력 값이 나올 수 있어 달력 종류를 함께 확인한다. */
const getLunarDay = (date: string) => {
  const format = new Intl.DateTimeFormat('en-u-ca-dangi', { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
  if (format.resolvedOptions().calendar !== 'dangi') return null;
  const parts = format.formatToParts(toTime(date));
  const valueOf = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${valueOf('month')}/${valueOf('day')}`;
};

const isHoliday = (date: string) => date.endsWith('-01-01') || LUNAR_HOLIDAYS.includes(getLunarDay(date) ?? '');

/** 다음 학사일이 종강이면 학기 중. 등록한 날짜가 모두 지났으면 학기 중으로 본다. */
const isTermDay = (date: string, dates: readonly ISemesterDate[]) => {
  const weekday = new Date(toTime(date)).getUTCDay();
  if (weekday === 0 || weekday === 6) return false;
  const next = dates.find((semester) => semester.date >= date);
  return !next || next.type === 'end' || next.date === date;
};

const getWeatherScene = (weather: TWeather | null | undefined, dust: TFineDust | null | undefined): TScene | null => {
  if (weather) {
    const { sky, rain, highest, lowest } = weather;
    if (sky === 'SNOW' || rain?.snow) return 'snow';
    if (sky === 'RAIN' || sky === 'THUNDER' || rain) return 'rain';
    if (isWindy(weather)) return 'wind';
    if (dust && getDustStatus(dust).isBad) return 'dust';
    if (highest >= HOT) return 'hot';
    if (lowest <= COLD) return 'cold';
    return null;
  }
  return dust && getDustStatus(dust).isBad ? 'dust' : null;
};

interface IPlanOptions {
  date: string; // YYYY-MM-DD
  hour: number;
  weather?: TWeather | null;
  fineDust?: TFineDust | null;
  events?: readonly TAcademicEvent[];
  hasGraduated?: boolean; // 졸업 요건을 모두 채웠는지
  hasSolvedMystery?: boolean; // 오늘의 추리를 맞히고 처음 홈에 왔는지
  semesterDates?: readonly ISemesterDate[];
}

export const getCharacterPlan = ({
  date,
  hour,
  weather,
  fineDust,
  events = [],
  hasGraduated = false,
  hasSolvedMystery = false,
  semesterDates = SEMESTER_DATES,
}: IPlanOptions): ICharacterPlan => {
  // 자정부터 1시까지는 전날 밤 시간표를 잇는다.
  const isLateNight = hour < SLEEP_START;
  const day = isLateNight ? addDays(date, -1) : date;
  const clock = isLateNight ? 24 : hour;
  const slot = TIMETABLE.findLast(({ start }) => clock >= start) ?? TIMETABLE[0]!;

  const exams = events.filter(({ title }) => /(중간|기말)(시험|고사)/.test(title));
  const isExam = exams.some(({ startsOn, endsOn }) => addDays(startsOn, -EXAM_DAYS) <= day && day <= endsOn);
  const isExamEve = clock >= 17 && exams.some(({ startsOn }) => addDays(startsOn, -1) === day);
  const isGraduationSeason = events.some(
    ({ title, startsOn }) =>
      title.includes('학위수여식') && addDays(startsOn, -GRADUATION_DAYS) <= day && day <= startsOn,
  );

  const kind = isExam ? 'exam' : isTermDay(day, semesterDates) ? 'term' : 'rest';
  const month = Number(day.slice(5, 7));
  const isAutumnAfternoon = kind !== 'exam' && slot.start === 14 && month >= 9 && month <= 11;
  const scenes = slot[kind].map((scene) => (isAutumnAfternoon && scene === 'tea' ? 'autumn' : scene));

  const getSpecial = (): TScene | null => {
    if (slot.start === SLEEP_START) return null;
    if (hasGraduated || isGraduationSeason) return 'graduation';
    const weatherScene = clock < NOON ? getWeatherScene(weather, fineDust) : null;
    if (weatherScene) return weatherScene;
    if (isHoliday(day) || isExamEve) return 'prostration';
    return hasSolvedMystery ? 'idea' : null;
  };

  return { slot: `${day}/${slot.start}`, isAsleep: scenes[0] === 'sleep', special: getSpecial(), scenes };
};
