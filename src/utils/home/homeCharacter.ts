/** [새 홈] 시간대와 캐릭터 성장 단계 고르기 */
export const DAY_TIMES = ['morning', 'day', 'evening', 'night'] as const;
export type TDayTime = (typeof DAY_TIMES)[number];
export type TCharacterStage = 1 | 2 | 3 | 4;

export const getDayTime = (hour: number): TDayTime => {
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
};

/** 이수 학기로 정하는 성장 단계. 성적표가 없으면 처음 단계로 본다. 리뷰 작성자의 단계를 정하는 서버(BE GrowthStage)와 같은 기준이어야 한다. */
export const getCharacterStage = (completedSemesters: number | undefined): TCharacterStage => {
  if (completedSemesters === undefined || completedSemesters < 2) return 1;
  if (completedSemesters < 4) return 2;
  return completedSemesters < 6 ? 3 : 4;
};
