/** [동아리] 상세 시트 밀어서 닫기 판단 검사 */
import { describe, expect, it } from 'vitest';

import { getReleaseVelocity, shouldCloseSheet, startsSheetDrag } from '@/utils/club/clubSheetDrag';

describe('startsSheetDrag', () => {
  it('내용이 맨 위일 때 아래로 밀면 시트를 끈다', () => {
    expect(startsSheetDrag(2, 10, 0)).toBe(true);
    // iOS에서 맨 위로 튕길 때는 스크롤 값이 음수가 된다.
    expect(startsSheetDrag(0, 10, -5)).toBe(true);
  });

  it('내용을 내려 읽는 중이거나 위로, 옆으로 밀면 끌지 않는다', () => {
    expect(startsSheetDrag(0, 10, 1)).toBe(false);
    expect(startsSheetDrag(0, -10, 0)).toBe(false);
    expect(startsSheetDrag(-12, 10, 0)).toBe(false);
  });
});

describe('getReleaseVelocity', () => {
  it('손을 떼기 직전 움직임으로 속도를 잰다', () => {
    const samples = [
      { y: 0, time: 0 },
      { y: 10, time: 200 },
      { y: 60, time: 250 },
    ];
    expect(getReleaseVelocity(samples, 250)).toBe(1);
  });

  it('멈췄다가 떼면 0이다', () => {
    const samples = [
      { y: 0, time: 0 },
      { y: 80, time: 50 },
    ];
    expect(getReleaseVelocity(samples, 500)).toBe(0);
  });
});

describe('shouldCloseSheet', () => {
  it('충분히 내리면 천천히 밀어도 닫는다', () => {
    expect(shouldCloseSheet(100, 0)).toBe(true);
    expect(shouldCloseSheet(99, 0)).toBe(false);
  });

  it('짧게 밀어도 빠르게 튕기면 닫고, 살짝 스친 것은 무시한다', () => {
    expect(shouldCloseSheet(40, 0.8)).toBe(true);
    expect(shouldCloseSheet(10, 2)).toBe(false);
  });

  it('많이 내렸어도 위로 튕기며 떼면 닫지 않는다', () => {
    expect(shouldCloseSheet(200, -0.8)).toBe(false);
  });
});
