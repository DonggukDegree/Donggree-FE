/**
 * [동글맵] 지도 아래 시트 (모바일)·왼쪽 패널 (PC)
 * 장소 목록과 장소 정보가 시트 하나를 같이 쓴다. 높이(접힘·중간·펼침)를 공유하므로 목록에서 장소를 열거나 ×로 닫아도
 * 높이가 그대로이고, 장소 정보를 끝까지 내리면 목록으로 바뀌면서 접힌다(닫기는 지도 화면이 onStageChange에서 처리).
 * 접혀 있으면 손잡이와 버튼 줄(actions)만 보인다. 장소 정보가 열린 동안 목록은 가려 두기만 해서 보던 위치로 돌아온다.
 * lg 이상은 지도 왼쪽 고정 패널이며 버튼 줄이 없고, 숨기기 손잡이는 지도 화면이 따로 둔다.
 */
import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';

import type { TPlaceSheetMethod } from '@/constants/analytics';
import { FEATURES } from '@/constants/features';
import useMapSheetDrag from '@/hooks/place/useMapSheetDrag';
import useIsWideScreen from '@/hooks/roadmap/useIsWideScreen';
import { MAP_SHEET_HEIGHTS, nextSheetStage, type TMapSheetStage } from '@/utils/place/mapSheet';

interface IMapSheetProps {
  stage: TMapSheetStage; // 모바일 시트 단계
  onStageChange: (stage: TMapSheetStage, method: TPlaceSheetMethod) => void;
  isPanelOpen: boolean; // PC 패널 펼침 여부
  isHidden: boolean; // 장소 등록·수정 중에는 통째로 가린다
  listKey: string; // 거른 조건. 바뀌면 목록을 맨 위부터 보여준다
  actions: ReactNode;
  list: ReactNode;
  detail: ReactNode; // 고른 장소가 없으면 null
  onCloseDetail: () => void;
}

const HANDLE_CLASS = 'flex w-full cursor-grab items-center justify-center';
const SCROLL_CLASS = 'min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain';

export default function MapSheet({
  stage,
  onStageChange,
  isPanelOpen,
  isHidden,
  listKey,
  actions,
  list,
  detail,
  onCloseDetail,
}: IMapSheetProps) {
  const { sheetRef, dragHeight, headerHandlers, onClickCapture } = useMapSheetDrag(stage, onStageChange);
  const isWide = useIsWideScreen();
  const listRef = useRef<HTMLDivElement>(null);
  const isDragging = dragHeight !== null;
  const hasDetail = detail !== null;

  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [listKey]);

  return (
    <div
      ref={sheetRef}
      onClickCapture={onClickCapture}
      style={{ '--map-sheet-height': isDragging ? `${dragHeight}px` : MAP_SHEET_HEIGHTS[stage] } as CSSProperties}
      className={`absolute inset-x-0 bottom-0 z-30 flex h-(--map-sheet-height) flex-col rounded-t-2xl bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.12)] motion-reduce:transition-none lg:inset-y-0 lg:right-auto lg:left-0 lg:h-full lg:w-100 lg:rounded-none lg:shadow-[4px_0_16px_rgba(0,0,0,0.08)] ${
        isDragging ? '' : 'max-lg:transition-[height] max-lg:duration-200'
      } ${isHidden ? 'invisible' : ''} ${
        isPanelOpen
          ? 'lg:transition-[translate] lg:duration-200'
          : 'lg:invisible lg:-translate-x-full lg:transition-[translate,visibility] lg:duration-200'
      }`}
    >
      <section
        aria-label="장소 목록"
        className={`flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-2xl ${hasDetail ? 'invisible' : ''}`}
      >
        <div {...headerHandlers} className="shrink-0 touch-none lg:hidden">
          <button
            type="button"
            aria-label={stage === 'full' ? '장소 목록 접기' : '장소 목록 펼치기'}
            aria-expanded={stage !== 'peek'}
            onClick={() => onStageChange(nextSheetStage(stage), 'handle')}
            className={`${HANDLE_CLASS} h-6`}
          >
            <span aria-hidden="true" className="h-1 w-10 rounded-full bg-coolgray-30" />
          </button>
          <div className="flex gap-2 px-4 pb-3">{actions}</div>
        </div>
        {/* 접혀 있을 때는 화면 밖 목록에 키보드 포커스가 가지 않게 막는다. 내려가는 동안에는 목록이 계속 보인다. */}
        <div
          ref={listRef}
          data-sheet-scroll
          inert={stage === 'peek' && !isWide && !isDragging}
          className={`${SCROLL_CLASS} ${FEATURES.BOTTOM_BAR ? 'pb-26 lg:pb-6' : 'pb-6'}`}
        >
          {list}
        </div>
      </section>

      {hasDetail && (
        <section
          aria-label="장소 정보"
          className="absolute inset-0 flex flex-col overflow-hidden rounded-t-2xl bg-white lg:rounded-none"
        >
          <div className="relative flex shrink-0 items-center justify-center pt-1 lg:justify-end lg:px-4 lg:pt-4">
            <div {...headerHandlers} className="w-full touch-none lg:hidden">
              <button
                type="button"
                aria-label={stage === 'full' ? '장소 정보 접기' : '장소 정보 펼치기'}
                aria-expanded={stage === 'full'}
                onClick={() => onStageChange(stage === 'full' ? 'half' : 'full', 'handle')}
                className={`${HANDLE_CLASS} h-9 px-12`}
              >
                <span aria-hidden="true" className="h-1 w-10 rounded-full bg-coolgray-30" />
              </button>
            </div>
            <button
              type="button"
              aria-label="장소 정보 닫기"
              onClick={onCloseDetail}
              className="absolute top-1.5 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-heading-6 text-coolgray-60 hover:bg-coolgray-10 lg:static"
            >
              ×
            </button>
          </div>
          <div
            data-sheet-scroll
            className={`${SCROLL_CLASS} px-5 lg:px-6 ${FEATURES.BOTTOM_BAR ? 'pb-26 lg:pb-14' : 'pb-14'}`}
          >
            {detail}
          </div>
        </section>
      )}
    </div>
  );
}
