/**
 * [새 홈] 개강일과 종강일. 학교 학사일정(https://www.dongguk.edu/schedule/detail)을 보고 한 해에 한 번 날짜순으로 추가한다.
 * 다음 날짜가 없으면 디데이 카드를 숨긴다.
 */
export interface ISemesterDate {
  type: 'start' | 'end';
  date: string;
}

export const SEMESTER_DATES: readonly ISemesterDate[] = [
  { type: 'start', date: '2026-09-01' },
  { type: 'end', date: '2026-12-14' },
  // 2027학년도 학사일정 공개 전이라 삼일절 다음 날로 둔 예상 날짜다. 공개되면 확인하고 1학기 종강일도 추가한다.
  { type: 'start', date: '2027-03-02' },
];
