/** [새 홈] 시간대, 캐릭터 성장 단계, 말풍선 문구 고르기 */
export const DAY_TIMES = ['morning', 'day', 'evening', 'night'] as const;
export type TDayTime = (typeof DAY_TIMES)[number];
export type TCharacterStage = 1 | 2 | 3 | 4;

export const getDayTime = (hour: number): TDayTime => {
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
};

/** 이수 학기로 정하는 성장 단계. 성적표가 없으면 처음 단계, 학생이 아니면 다 자란 단계로 본다. 리뷰 작성자의 단계를 정하는 서버(BE GrowthStage)와 같은 기준이어야 한다. */
export const getCharacterStage = (isStudent: boolean, completedSemesters: number | undefined): TCharacterStage => {
  if (!isStudent) return 4;
  if (completedSemesters === undefined || completedSemesters < 2) return 1;
  if (completedSemesters < 4) return 2;
  return completedSemesters < 6 ? 3 : 4;
};

const LINES: Record<TDayTime, readonly string[]> = {
  morning: ['좋은 아침! 오늘도 한 잎만큼 자라 보자', '아침은 먹었어?', '헤헤, 간지러워'],
  day: ['나는 지금 공부 중이야. 같이 할래?', '잠깐 쉬어 가도 괜찮아', '헤헤, 간지러워'],
  evening: ['오늘도 수고했어', '집에 갈 땐 따뜻하게 입고 가', '헤헤, 간지러워'],
  night: ['쿨쿨…', '음냐… 졸업… 학사모…', '으응, 아직 안 자? 얼른 자자'],
};

interface ILineOptions {
  time: TDayTime;
  needsTranscript: boolean;
  hasOpenMystery: boolean;
}

/** 말풍선 문구 목록. 누를 때마다 다음 문구로 넘어간다. 성적표가 없으면 그 안내가 맨 앞이다. */
export const getCharacterLines = ({ time, needsTranscript, hasOpenMystery }: ILineOptions) => [
  ...(needsTranscript ? ['성적표를 올리면 내가 자라날 수 있어'] : []),
  ...LINES[time],
  ...(hasOpenMystery && time !== 'night' ? ['정각원에 오늘의 사건이 남아 있어'] : []),
];
