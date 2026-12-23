/** [새 홈] 학기 중이면 종강, 방학 중이면 개강까지 남은 날 계산. 날짜는 모두 YYYY-MM-DD다. */
import { type ISemesterDate, SEMESTER_DATES } from '@/constants/semesterDates';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const toDateKey = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');

/** 두 날짜(YYYY-MM-DD) 사이의 남은 날 표시. 당일은 D-DAY */
export const getDdayBadge = (today: string, date: string) => {
  const days = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
  return days === 0 ? 'D-DAY' : `D-${days}`;
};

export const getSemesterDday = (today: string, dates: readonly ISemesterDate[] = SEMESTER_DATES) => {
  // 당일은 D-DAY로 보이고, 다음 날부터 그다음 날짜로 넘어간다.
  const next = dates.find(({ date }) => date >= today);
  if (!next) return null;
  const target = new Date(`${next.date}T00:00:00Z`);
  return {
    title: next.type === 'start' ? '개강까지' : '종강까지',
    date: `${target.getUTCMonth() + 1}월 ${target.getUTCDate()}일 ${WEEKDAYS[target.getUTCDay()]}요일`,
    badge: getDdayBadge(today, next.date),
  };
};
