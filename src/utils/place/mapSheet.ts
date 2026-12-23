/** [동글맵] 모바일 아래 시트(장소 목록·장소 정보 공용)의 단계(접힘·중간·펼침)와 손을 뗐을 때 머무를 단계 계산 */
import type { TAnalyticsEvent } from '@/constants/analytics';
import { FEATURES } from '@/constants/features';

export type TMapSheetStage = 'peek' | 'half' | 'full';

// 모바일 바텀바가 가리는 높이(바 66px + 아래 여백 16px + 틈 2px).
const BOTTOM_BAR_SPACE_PX = FEATURES.BOTTOM_BAR ? 84 : 0;
// 접힘은 손잡이(24px)와 버튼 줄(44px + 아래 여백 12px)까지만 보인다. 바텀바가 있으면 그 위로 보이게 높인다.
export const MAP_SHEET_PEEK_PX = 80 + BOTTOM_BAR_SPACE_PX;
const HALF_RATIO = 0.42;
const FULL_RATIO = 0.88;
// 이보다 빠르게(px/ms) 튕기면 가까운 단계 대신 튕긴 방향의 다음 단계로 간다.
const FLING_VELOCITY = 0.5;

const STAGES: readonly TMapSheetStage[] = ['peek', 'half', 'full'];

export const MAP_SHEET_HEIGHTS: Record<TMapSheetStage, string> = {
  peek: `${MAP_SHEET_PEEK_PX}px`,
  half: `${HALF_RATIO * 100}%`,
  full: `${FULL_RATIO * 100}%`,
};

const stageHeightPx = (stage: TMapSheetStage, mapHeight: number) => {
  if (stage === 'peek') return MAP_SHEET_PEEK_PX;
  return mapHeight * (stage === 'half' ? HALF_RATIO : FULL_RATIO);
};

/** 끄는 동안의 높이를 접힘과 펼침 사이로 제한한다. */
export const clampSheetHeight = (height: number, mapHeight: number) =>
  Math.max(MAP_SHEET_PEEK_PX, Math.min(stageHeightPx('full', mapHeight), height));

/** 손을 뗀 높이와 속도(위로 올릴 때 양수, px/ms)로 머무를 단계를 고른다. */
export const settleSheetStage = (height: number, velocity: number, mapHeight: number): TMapSheetStage => {
  if (velocity >= FLING_VELOCITY) return STAGES.find((stage) => stageHeightPx(stage, mapHeight) > height) ?? 'full';
  if (velocity <= -FLING_VELOCITY)
    return [...STAGES].reverse().find((stage) => stageHeightPx(stage, mapHeight) < height) ?? 'peek';
  const distance = (stage: TMapSheetStage) => Math.abs(stageHeightPx(stage, mapHeight) - height);
  return STAGES.reduce((nearest, stage) => (distance(stage) < distance(nearest) ? stage : nearest));
};

/** 손잡이를 누르면 한 단계씩 올라가고, 다 펼쳐졌으면 접는다. */
export const nextSheetStage = (stage: TMapSheetStage): TMapSheetStage =>
  stage === 'peek' ? 'half' : stage === 'half' ? 'full' : 'peek';

/** 단계가 바뀔 때 남길 이벤트와 높이. 펼침에서 중간으로 줄인 것은 보던 화면이 그대로라 남기지 않는다. */
export const getSheetStageEvent = (
  previous: TMapSheetStage,
  next: TMapSheetStage,
  hasDetail: boolean,
): { name: TAnalyticsEvent; stage: TMapSheetStage } | null => {
  if (previous === next) return null;
  if (next === 'peek') return { name: hasDetail ? 'place_detail_close' : 'place_list_close', stage: previous };
  if (previous === 'peek') return { name: 'place_list_open', stage: next };
  if (next === 'full') return { name: hasDetail ? 'place_detail_expand' : 'place_list_expand', stage: next };
  return null;
};
