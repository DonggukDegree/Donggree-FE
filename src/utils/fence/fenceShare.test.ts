import { describe, expect, it } from 'vitest';

import { fenceShareText } from '@/utils/fence/fenceShare';

const base = {
  size: 7,
  elapsedSeconds: 95,
  hintsUsed: 0,
  newRecord: false,
  streak: null,
  date: new Date(2026, 10, 29),
  url: 'https://example.test/slitherlink',
};

describe('울타리치기 결과 공유 문구', () => {
  it('날짜·크기·시간·힌트·링크를 한 줄씩 담는다', () => {
    expect(fenceShareText(base)).toBe(
      [
        '🌱 울타리치기 - 2026.11.29',
        '✅ 7×7 완성 ⏱️ 1:35',
        '💡 힌트 없이 완성',
        '🔗 게임하러 가기 https://example.test/slitherlink',
      ].join('\n'),
    );
  });

  it('회원은 스트릭, 기록을 세우면 최고 기록 줄을 더하고 힌트 수를 적는다', () => {
    const text = fenceShareText({ ...base, hintsUsed: 2, newRecord: true, streak: 4 });
    expect(text).toContain('💡 힌트 2회 사용');
    expect(text).toContain('🏆 최고 기록 갱신!');
    expect(text).toContain('🔥 4일 연속 완성');
  });
});
