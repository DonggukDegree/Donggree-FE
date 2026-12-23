/** [에스컬레이터 실시간] 에스컬레이터 상태 문구 검증 */
import { expect, it } from 'vitest';

import type { TEscalator } from '@/types/commute/TEscalator';
import { getEscalatorBasis, getEscalatorName, getEscalatorStatus } from '@/utils/home/escalator';

const escalator = (values: Partial<TEscalator>): TEscalator => ({
  id: 'DONGGUK_6',
  station: '동대입구',
  exit: 6,
  stopped: null,
  source: 'NONE',
  stoppedCount: 0,
  runningCount: 0,
  updatedAt: null,
  myReport: null,
  ...values,
});

it('지금 상태와 같은 제보를 한 사람 수만 보여 줌', () => {
  expect(getEscalatorName(escalator({}))).toBe('동대입구역 6번 출구');
  expect(getEscalatorStatus(escalator({ stopped: true, stoppedCount: 3, runningCount: 1 }))).toEqual({
    text: '멈췄어요',
    count: 3,
  });
  expect(getEscalatorStatus(escalator({ stopped: false, stoppedCount: 3, runningCount: 1 }))).toEqual({
    text: '운행 중',
    count: 1,
  });
  expect(getEscalatorStatus(escalator({}))).toEqual({ text: '제보해 주세요', count: 0 });
});

it('제보와 공식 데이터를 구분하고 확인한 시각을 밝힘', () => {
  const now = Date.parse('2027-03-02T09:00:00+09:00');
  const updatedAt = '2027-03-02T08:52:00';
  expect(getEscalatorBasis(escalator({ source: 'REPORT', updatedAt }), now)).toBe('오전 8:52 제보');
  expect(getEscalatorBasis(escalator({ source: 'OFFICIAL', updatedAt }), now)).toBe('오전 8:52 서울교통공사 확인');
  expect(getEscalatorBasis(escalator({}), now)).toBeNull();
});
