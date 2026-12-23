import { describe, expect, it } from 'vitest';

import { SEMESTER_DATES } from '@/constants/semesterDates';
import { getSemesterDday, toDateKey } from '@/utils/home/semesterDday';

const DATES = [
  { type: 'start', date: '2026-09-01' },
  { type: 'end', date: '2026-12-14' },
  { type: 'start', date: '2027-03-02' },
] as const;

describe('getSemesterDday', () => {
  it('학기 중에는 종강까지 남은 날을 보여준다', () => {
    expect(getSemesterDday('2026-12-01', DATES)).toEqual({
      title: '종강까지',
      date: '12월 14일 월요일',
      badge: 'D-13',
    });
  });

  it('종강 당일은 D-DAY이고 다음 날부터 개강을 센다', () => {
    expect(getSemesterDday('2026-12-14', DATES)?.badge).toBe('D-DAY');
    expect(getSemesterDday('2026-12-15', DATES)).toMatchObject({ title: '개강까지', badge: 'D-77' });
  });

  it('다음 날짜가 등록되지 않았으면 null이다', () => {
    expect(getSemesterDday('2027-03-03', DATES)).toBeNull();
  });
});

describe('SEMESTER_DATES', () => {
  it('날짜순이고 개강과 종강이 번갈아 나온다', () => {
    const dates = SEMESTER_DATES.map(({ date }) => date);
    expect(dates).toEqual([...new Set(dates)].sort());
    const firstType = SEMESTER_DATES[0]?.type;
    expect(SEMESTER_DATES.every(({ type }, index) => (type === firstType) === (index % 2 === 0))).toBe(true);
  });
});

describe('toDateKey', () => {
  it('기기 날짜를 두 자리로 맞춘다', () => {
    expect(toDateKey(new Date(2027, 2, 2, 0, 5))).toBe('2027-03-02');
  });
});
