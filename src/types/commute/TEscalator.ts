import type { TCommonResponse } from '@/types/common';

export type TEscalatorId = 'CHUNGMURO_1' | 'DONGGUK_6';

export type TEscalator = {
  id: TEscalatorId;
  station: string;
  exit: number;
  stopped: boolean | null; // 알 수 없으면 null
  source: 'REPORT' | 'OFFICIAL' | 'NONE'; // 회원 제보, 서울교통공사, 정보 없음
  stoppedCount: number; // 최근 3시간에 멈췄다고 알려준 회원 수
  runningCount: number;
  updatedAt: string | null; // 한국 시각, 시간대 표시 없음
  myReport: boolean | null; // 내가 최근에 알려준 상태(멈췄으면 true)
};

// GET /api/commute/escalators, PUT /api/commute/escalators/{id}/report
export type TEscalatorsResponse = TCommonResponse<{ escalators: TEscalator[] }>;
