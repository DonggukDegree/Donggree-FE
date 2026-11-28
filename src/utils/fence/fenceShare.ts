/** [울타리치기] 공유할 결과 텍스트. 정답 판 모양은 넣지 않고 크기·시간·힌트·기록만 담는다. */
import { formatFenceTime } from '@/utils/fence/fenceGrid';

type TFenceShare = {
  size: number;
  elapsedSeconds: number;
  hintsUsed: number;
  newRecord: boolean;
  streak: number | null; // 비회원은 스트릭이 없어 null
  date: Date;
  url: string;
};

const formatDate = (date: Date) =>
  `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;

export const fenceShareText = ({ size, elapsedSeconds, hintsUsed, newRecord, streak, date, url }: TFenceShare) =>
  [
    `🌱 울타리치기 - ${formatDate(date)}`,
    `✅ ${size}×${size} 완성 ⏱️ ${formatFenceTime(elapsedSeconds)}`,
    hintsUsed > 0 ? `💡 힌트 ${hintsUsed}회 사용` : '💡 힌트 없이 완성',
    newRecord ? '🏆 최고 기록 갱신!' : null,
    streak ? `🔥 ${streak}일 연속 완성` : null,
    `🔗 게임하러 가기 ${url}`,
  ]
    .filter(Boolean)
    .join('\n');
