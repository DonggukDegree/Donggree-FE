import { describe, expect, it } from 'vitest';

import type { ISemesterDate } from '@/constants/semesterDates';
import type { TWeather } from '@/types/campus/TCampus';
import { getCharacterPlan } from '@/utils/home/characterPlan';

const semesterDates: ISemesterDate[] = [
  { type: 'start', date: '2027-03-02' },
  { type: 'end', date: '2027-06-21' },
  { type: 'start', date: '2027-09-01' },
  { type: 'end', date: '2027-12-20' },
];
const EVENTS = [
  { title: '1학기 중간시험', startsOn: '2027-04-20', endsOn: '2027-04-26' },
  { title: '2026년 가을 학위수여식(서울캠퍼스)', startsOn: '2027-08-20', endsOn: '2027-08-20' },
];
const CALM: TWeather = { temperature: 15, highest: 20, lowest: 10, sky: 'CLEAR', rain: null, maxGust: 3 };
const planOf = (now: string, options = {}) =>
  getCharacterPlan({
    date: now.slice(0, 10),
    hour: Number(now.slice(11)),
    events: EVENTS,
    weather: CALM,
    semesterDates,
    ...options,
  });

describe('캐릭터 시간표', () => {
  it.each([
    ['학기 중 평일', '2027-03-10T09', ['study', 'laptop']],
    ['주말', '2027-03-13T09', ['wake', 'music']],
    ['방학 평일', '2027-02-10T09', ['wake', 'music']],
    ['개강일', '2027-03-02T09', ['study', 'laptop']],
    ['시험 1주 전 토요일', '2027-04-17T14', ['laptop', 'doze-study', 'study']],
    ['가을 오후', '2027-10-13T14', ['laptop', 'doze-study', 'autumn']],
  ])('%s', (_, now, scenes) => expect(planOf(now).scenes).toEqual(scenes));

  it('자정이 지나도 1시까지는 전날 밤 시간표를 잇는다', () => {
    expect(planOf('2027-03-11T00').slot).toBe(planOf('2027-03-10T23').slot);
    expect(planOf('2027-03-11T01')).toMatchObject({ isAsleep: true, scenes: ['sleep'] });
  });
});

describe('특이 장면', () => {
  it.each([
    ['눈', { rain: { startHour: 15, snow: true } }, 'snow'],
    ['비', { rain: { startHour: 15, snow: false } }, 'rain'],
    ['바람', { maxGust: 16 }, 'wind'],
    ['더위', { highest: 33 }, 'hot'],
    ['추위', { lowest: -10 }, 'cold'],
    ['맑은 날', {}, null],
  ])('%s은 오전에만 보인다', (_, weather, scene) => {
    const options = { weather: { ...CALM, ...weather } };
    expect(planOf('2027-03-10T11', options).special).toBe(scene);
    expect(planOf('2027-03-10T12', options).special).toBeNull();
  });

  it('날씨를 모르거나 맑아도 미세먼지가 나쁘면 알린다', () => {
    const fineDust = { pm10: 100, pm25: 40, grade: 'BAD' };
    expect(planOf('2027-03-10T09', { fineDust }).special).toBe('dust');
    expect(planOf('2027-03-10T09', { fineDust, weather: null }).special).toBe('dust');
  });

  it('졸업 시즌과 졸업 요건을 채운 회원은 날씨보다 졸업이 먼저다', () => {
    const weather = { ...CALM, maxGust: 20 };
    expect(planOf('2027-08-06T09', { weather }).special).toBe('graduation');
    expect(planOf('2027-08-05T09', { weather }).special).toBe('wind');
    expect(planOf('2027-08-21T09', { weather }).special).toBe('wind');
    expect(planOf('2027-03-10T15', { hasGraduated: true }).special).toBe('graduation');
  });

  it.each(['2027-01-01T15', '2027-02-07T15', '2027-05-13T15', '2027-09-15T15', '2027-04-19T17'])(
    '명절과 시험 전날 저녁은 큰절(%s)',
    (now) => expect(planOf(now).special).toBe('prostration'),
  );

  it('시험 전날 낮에는 큰절이 없고, 추리를 맞히면 유레카', () => {
    expect(planOf('2027-04-19T15').special).toBeNull();
    expect(planOf('2027-03-10T15', { hasSolvedMystery: true }).special).toBe('idea');
  });

  it('새벽에는 자기만 한다', () => expect(planOf('2027-08-10T03', { hasGraduated: true }).special).toBeNull());
});
