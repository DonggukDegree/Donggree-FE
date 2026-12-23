/** [에스컬레이터 실시간] 에스컬레이터 상태를 화면 문구로 바꾼다. */
import type { TEscalator } from '@/types/commute/TEscalator';
import { describeNotificationTime } from '@/utils/notification/notification';

export const getEscalatorName = ({ station, exit }: TEscalator) => `${station}역 ${exit}번 출구`;

/** 상태와, 그 상태라고 알려준 사람 수 */
export const getEscalatorStatus = ({ stopped, stoppedCount, runningCount }: TEscalator) => {
  if (stopped === null) return { text: '제보해 주세요', count: 0 };
  return stopped ? { text: '멈췄어요', count: stoppedCount } : { text: '운행 중', count: runningCount };
};

/** 무엇을 보고 언제 확인한 상태인지. 공식 데이터는 출처를 밝혀야 한다(공공누리 1유형). */
export const getEscalatorBasis = ({ source, updatedAt }: TEscalator, now: number) => {
  if (source === 'NONE' || !updatedAt) return null;
  const { label } = describeNotificationTime(updatedAt, now);
  return source === 'REPORT' ? `${label} 제보` : `${label} 서울교통공사 확인`;
};
