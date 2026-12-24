/** [동글맵] 아래 시트가 멈추는 단계 검사 */
import { describe, expect, it } from 'vitest';

import {
  clampSheetHeight,
  getSheetStageEvent,
  MAP_SHEET_PEEK_PX,
  nextSheetStage,
  settleSheetStage,
} from '@/utils/place/mapSheet';

// 지도 높이 700px이면 접힘 80, 중간 294, 펼침 616.
const MAP_HEIGHT = 700;

describe('아래 시트 단계', () => {
  it('천천히 놓으면 가장 가까운 단계에 멈춤', () => {
    expect(settleSheetStage(120, 0, MAP_HEIGHT)).toBe('peek');
    expect(settleSheetStage(250, 0.1, MAP_HEIGHT)).toBe('half');
    expect(settleSheetStage(520, -0.1, MAP_HEIGHT)).toBe('full');
  });

  it('빠르게 튕기면 거리와 상관없이 그 방향의 다음 단계로 감', () => {
    expect(settleSheetStage(110, 0.8, MAP_HEIGHT)).toBe('half');
    expect(settleSheetStage(310, 0.8, MAP_HEIGHT)).toBe('full');
    expect(settleSheetStage(590, -0.8, MAP_HEIGHT)).toBe('half');
    expect(settleSheetStage(280, -0.8, MAP_HEIGHT)).toBe('peek');
  });

  it('끝 단계에서 더 튕겨도 끝 단계를 유지', () => {
    expect(settleSheetStage(616, 2, MAP_HEIGHT)).toBe('full');
    expect(settleSheetStage(MAP_SHEET_PEEK_PX, -2, MAP_HEIGHT)).toBe('peek');
  });

  it('끄는 높이는 접힘과 펼침 사이로 제한', () => {
    expect(clampSheetHeight(10, MAP_HEIGHT)).toBe(MAP_SHEET_PEEK_PX);
    expect(clampSheetHeight(900, MAP_HEIGHT)).toBe(616);
    expect(clampSheetHeight(300, MAP_HEIGHT)).toBe(300);
  });

  it('손잡이를 누르면 접힘, 중간, 펼침 순으로 돌아감', () => {
    expect(nextSheetStage('peek')).toBe('half');
    expect(nextSheetStage('half')).toBe('full');
    expect(nextSheetStage('full')).toBe('peek');
  });

  it('단계가 바뀌면 목록과 장소 정보를 구분해 이벤트를 고름', () => {
    expect(getSheetStageEvent('peek', 'half', false)).toEqual({ name: 'place_list_open', stage: 'half' });
    expect(getSheetStageEvent('peek', 'full', false)).toEqual({ name: 'place_list_open', stage: 'full' });
    expect(getSheetStageEvent('half', 'full', false)).toEqual({ name: 'place_list_expand', stage: 'full' });
    expect(getSheetStageEvent('full', 'peek', false)).toEqual({ name: 'place_list_close', stage: 'full' });
    expect(getSheetStageEvent('half', 'full', true)).toEqual({ name: 'place_detail_expand', stage: 'full' });
    expect(getSheetStageEvent('half', 'peek', true)).toEqual({ name: 'place_detail_close', stage: 'half' });
    // 제자리로 돌아오거나 펼침에서 중간으로 줄인 것은 남기지 않는다.
    expect(getSheetStageEvent('half', 'half', false)).toBeNull();
    expect(getSheetStageEvent('full', 'half', true)).toBeNull();
  });
});
