/**
 * [동글맵] 사용 설명 단계별 그림
 * 공용 GuideModal 위쪽 칸에 들어간다. 단계에 들어올 때 한 번 재생되고, 강조 요소만 계속 움직인다.
 * 핀·칩·버튼은 실제 지도와 같은 색·모양(카테고리 색, 숨은 맛집 남색, 주황 장소 등록 버튼, 원형 흰 버튼)으로 그린다.
 * 애니메이션 규칙은 guideModal.css.
 */
import type { ComponentType, CSSProperties, ReactNode } from 'react';

import Bookmark from '@/assets/icons/bookmark.svg?react';
import Help from '@/assets/icons/help.svg?react';
import Locate from '@/assets/icons/locate.svg?react';
import Pencil from '@/assets/icons/pencil.svg?react';
import Plus from '@/assets/icons/plus.svg?react';
import School from '@/assets/icons/school.svg?react';
import { HIDDEN_GEM, PLACE_CATEGORY_BY_VALUE, type TMapGuideIllustration } from '@/constants/place';
import type { TPlaceCategory } from '@/types/place/TPlace';
import { guideTiming as timing } from '@/utils/guide';

// ── 공용 조각 ──

// 길 두 줄이 지나는 작은 지도 판.
function MapBoard({ className = 'h-36', children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`relative w-64 overflow-hidden rounded-xl bg-[#eef1e6] shadow-sm ${className}`}>
      <span className="absolute top-[58%] -left-4 h-2.5 w-[120%] -rotate-6 bg-white" />
      <span className="absolute -top-4 left-[40%] h-[130%] w-2 rotate-12 bg-white" />
      {children}
    </div>
  );
}

// 지도 위 한 점(왼쪽·위 비율)에 끝이 오도록 놓는다. 움직임은 안쪽 요소에 준다.
function At({ left, top, children }: { left: string; top: string; children: ReactNode }) {
  return (
    <span className="absolute -translate-x-1/2 -translate-y-full" style={{ left, top }}>
      {children}
    </span>
  );
}

function PinTail({ color }: { color: string }) {
  return (
    <span
      className="relative z-0 -mt-1 h-0 w-0 border-x-[5px] border-t-[8px] border-x-transparent"
      style={{ borderTopColor: color }}
    />
  );
}

// 실제 아이콘 핀(카테고리 색 원 + 이모지 + 꼬리). 숨은 맛집 칩을 고르면 남색 ✨.
function IconPin({ emoji, color }: { emoji: string; color: string }) {
  return (
    <span className="flex flex-col items-center">
      <span
        className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[13px] shadow-md"
        style={{ background: color }}
      >
        {emoji}
      </span>
      <PinTail color={color} />
    </span>
  );
}

function CategoryPin({ category }: { category: TPlaceCategory }) {
  const { emoji, color } = PLACE_CATEGORY_BY_VALUE[category];
  return <IconPin emoji={emoji} color={color} />;
}

// 실제 이름 라벨 핀(흰 알약 + 이모지·이름·평균 별점).
function LabelPin({ emoji, name, rating }: { emoji: string; name: string; rating?: string }) {
  return (
    <span className="flex flex-col items-center">
      <span className="relative z-10 flex items-center gap-1 rounded-full border border-coolgray-20 bg-white px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-coolgray-90 shadow-md">
        <span>{emoji}</span>
        {name}
        {rating && <span className="text-primary-60">★{rating}</span>}
      </span>
      <PinTail color="#ffffff" />
    </span>
  );
}

// 정해진 때에 눌리며 물결이 퍼진다.
function Tap({ at, children }: { at: number; children: ReactNode }) {
  return (
    <span className="guide-press relative inline-flex" style={timing(at)}>
      {children}
      <span className="guide-ripple absolute inset-0 rounded-full bg-primary-60/40" style={timing(at)} />
    </span>
  );
}

// 정해진 때에 앞 모습이 사라지고 뒤 모습으로 바뀐다(같은 자리에 겹쳐 둔다).
function Swap({ at, before, after }: { at: number; before: ReactNode; after: ReactNode }) {
  return (
    <span className="inline-grid">
      <span className="guide-pop [grid-area:1/1]" style={timing(at)}>
        {after}
      </span>
      <span className="guide-fade-out [grid-area:1/1]" style={timing(at)}>
        {before}
      </span>
    </span>
  );
}

type TChipLook = 'idle' | 'selected' | 'gemIdle' | 'gemSelected';
const CHIP_LOOKS: Record<TChipLook, string> = {
  idle: 'border-coolgray-30 bg-white text-coolgray-90',
  selected: 'border-primary-60 bg-primary-60 text-white',
  gemIdle: 'border-primary-60 bg-primary-30 text-primary-90',
  gemSelected: 'border-[#1f2a5c] bg-[#1f2a5c] text-white',
};

// 지도 위쪽 칩(윗줄)과 세부·태그 칩(아랫줄)을 줄여 그린다.
function Chip({ look = 'idle', small = false, children }: { look?: TChipLook; small?: boolean; children: ReactNode }) {
  return (
    <span
      className={`flex shrink-0 items-center gap-1 rounded-full border whitespace-nowrap shadow-sm ${
        small ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-[12px] font-semibold'
      } ${CHIP_LOOKS[look]}`}
    >
      {children}
    </span>
  );
}

// 지도 오른쪽의 흰 원형 버튼.
function RoundButton({ className = 'text-coolgray-90', children }: { className?: string; children: ReactNode }) {
  return (
    <span className={`flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-md ${className}`}>
      {children}
    </span>
  );
}

const pointBadge = (style: CSSProperties, label: string) => (
  <span className="guide-float rounded-full bg-primary-60 px-2 py-0.5 text-[11px] font-bold text-white" style={style}>
    {label}
  </span>
);

// ── 단계별 그림 ──

// 1. 소개: 학교를 중심으로 반경이 퍼지고, 동국대생이 모은 장소 핀이 하나씩 꽂힌다.
function Intro() {
  const pins: { category: TPlaceCategory; left: string; top: string }[] = [
    { category: 'RESTAURANT', left: '20%', top: '36%' },
    { category: 'CAFE', left: '76%', top: '28%' },
    { category: 'STUDY', left: '24%', top: '90%' },
    { category: 'BAR', left: '80%', top: '86%' },
  ];
  return (
    <MapBoard>
      <span
        className="guide-pop absolute top-1/2 left-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-primary-60/60 bg-primary-60/5"
        style={timing(200)}
      />
      <span className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-coolgray-90 shadow-md">
        <School className="h-5 w-5" />
      </span>
      {pins.map((pin, index) => (
        <At key={pin.category} left={pin.left} top={pin.top}>
          <span className="guide-drop block" style={timing(700 + index * 250)}>
            <CategoryPin category={pin.category} />
          </span>
        </At>
      ))}
      <At left="50%" top="32%">
        <span className="guide-drop block" style={timing(1800)}>
          <span className="guide-pulse block" style={timing(2400)}>
            <LabelPin emoji="🍚" name="동글 식당" rating="4.6" />
          </span>
        </span>
      </At>
    </MapBoard>
  );
}

// 2. 칩 고르기: 카페 칩을 누르면 세부 칩이 열리고, 지도에는 카페 핀만 남는다.
function Filter() {
  const tapAt = 700;
  const pins: { category: TPlaceCategory; left: string; top: string }[] = [
    { category: 'CAFE', left: '22%', top: '70%' },
    { category: 'RESTAURANT', left: '44%', top: '55%' },
    { category: 'CAFE', left: '62%', top: '92%' },
    { category: 'BAR', left: '82%', top: '62%' },
  ];
  return (
    <div className="flex w-64 flex-col gap-2">
      <div className="flex gap-1.5">
        <Swap at={tapAt} before={<Chip look="selected">전체</Chip>} after={<Chip>전체</Chip>} />
        <Chip>🍚 음식점</Chip>
        <Tap at={tapAt}>
          <Swap at={tapAt} before={<Chip>☕ 카페</Chip>} after={<Chip look="selected">☕ 카페</Chip>} />
        </Tap>
      </div>
      <div className="flex gap-1.5">
        {['디저트/베이커리', '커피 전문'].map((label, index) => (
          <span key={label} className="guide-pop" style={timing(tapAt + 400 + index * 150)}>
            <Chip small>{label}</Chip>
          </span>
        ))}
      </div>
      <MapBoard className="h-20">
        {pins.map((pin) => (
          <At key={`${pin.category}-${pin.left}`} left={pin.left} top={pin.top}>
            <span
              className={`block ${pin.category === 'CAFE' ? 'guide-pulse' : 'guide-fade-out'}`}
              style={timing(tapAt + 300)}
            >
              <CategoryPin category={pin.category} />
            </span>
          </At>
        ))}
      </MapBoard>
    </div>
  );
}

// 3. 숨은 맛집: 숨은 맛집 칩을 누르면 테마 칩이 열리고, 숨은 맛집인 곳만 남색 ✨ 핀으로 바뀐다.
function HiddenGem() {
  const tapAt = 700;
  const pins: { category: TPlaceCategory; left: string; top: string; isGem: boolean }[] = [
    { category: 'RESTAURANT', left: '24%', top: '70%', isGem: true },
    { category: 'BAR', left: '50%', top: '56%', isGem: false },
    { category: 'CAFE', left: '76%', top: '90%', isGem: true },
  ];
  return (
    <div className="flex w-64 flex-col gap-2">
      <div className="flex gap-1.5">
        <Tap at={tapAt}>
          <Swap
            at={tapAt}
            before={<Chip look="gemIdle">✨ 숨은 맛집</Chip>}
            after={<Chip look="gemSelected">✨ 숨은 맛집</Chip>}
          />
        </Tap>
        <Swap at={tapAt} before={<Chip look="selected">전체</Chip>} after={<Chip>전체</Chip>} />
      </div>
      <div className="flex gap-1.5">
        {['혼밥 맛집', '공부 맛집', '지름길 맛집'].map((label, index) => (
          <span key={label} className="guide-pop" style={timing(tapAt + 400 + index * 150)}>
            <Chip small>{label}</Chip>
          </span>
        ))}
      </div>
      <MapBoard className="h-20">
        {pins.map((pin) => (
          <At key={pin.category} left={pin.left} top={pin.top}>
            {pin.isGem ? (
              <Swap
                at={tapAt + 300}
                before={<CategoryPin category={pin.category} />}
                after={<IconPin emoji={HIDDEN_GEM.emoji} color={HIDDEN_GEM.color} />}
              />
            ) : (
              <span className="guide-fade-out block" style={timing(tapAt + 300)}>
                <CategoryPin category={pin.category} />
              </span>
            )}
          </At>
        ))}
      </MapBoard>
    </div>
  );
}

// 모바일 장소 목록 시트의 접힌 모습(손잡이와 버튼 줄). 지도 판 아래에 붙인다.
function PeekSheet({ children }: { children: ReactNode }) {
  return (
    <span className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5 rounded-t-xl bg-white px-2.5 pt-1.5 pb-2.5 shadow-[0_-2px_8px_rgba(0,0,0,0.12)]">
      <span className="h-1 w-7 rounded-full bg-coolgray-30" />
      <span className="flex w-full items-center justify-center gap-1.5">{children}</span>
    </span>
  );
}

function SheetPill({ filled = false, children }: { filled?: boolean; children: ReactNode }) {
  return (
    <span
      className={`flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold whitespace-nowrap ${
        filled ? 'border-primary-60 bg-primary-60 text-white' : 'border-coolgray-30 bg-white text-coolgray-90'
      }`}
    >
      {children}
    </span>
  );
}

// 4. 장소 등록: 아래 시트의 주황 장소 등록 버튼을 누르면 새 핀이 꽂히고 500P가 떠오른다.
function Register() {
  const pressAt = 600;
  return (
    <MapBoard>
      <At left="50%" top="58%">
        <span className="flex flex-col items-center gap-1">
          {pointBadge(timing(pressAt + 1100), '+500P')}
          <span className="guide-drop block" style={timing(pressAt + 500)}>
            <LabelPin emoji="🍚" name="새로 찾은 국밥집" />
          </span>
        </span>
      </At>
      <PeekSheet>
        <SheetPill>
          <Bookmark className="h-3.5 w-3.5" />
          북마크
        </SheetPill>
        <Tap at={pressAt}>
          <SheetPill filled>
            <Plus className="h-3.5 w-3.5" />
            장소 등록
          </SheetPill>
        </Tap>
        <SheetPill>
          <School className="h-3.5 w-3.5" />
          학교
        </SheetPill>
      </PeekSheet>
    </MapBoard>
  );
}

// 5. 리뷰·정보 수정: 별이 하나씩 채워지고 리뷰가 올라간 뒤 100P, 이어서 '장소 수정' 칩이 눌려 정보가 고쳐진 뒤 100P.
function Review() {
  const starGap = 180;
  const reviewAt = 300 + starGap * 5;
  const editAt = 2400;
  return (
    <div className="w-60 rounded-xl bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold text-coolgray-90">☕ 동글 카페</span>
        <Tap at={editAt}>
          <span className="flex items-center gap-1 rounded-full border border-coolgray-30 bg-white px-2.5 py-0.5 text-body-xs text-coolgray-60">
            <Pencil className="h-3.5 w-3.5" />
            장소 수정
          </span>
        </Tap>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="flex text-[18px] leading-none">
          {[1, 2, 3, 4, 5].map((star) => (
            <span key={star} className="relative">
              <span className="text-coolgray-20">★</span>
              <span className="guide-pop absolute inset-0 text-primary-60" style={timing(300 + star * starGap)}>
                ★
              </span>
            </span>
          ))}
        </span>
        {pointBadge(timing(reviewAt + 800), '+100P')}
      </div>
      <div className="mt-2 flex flex-col gap-1.5 rounded-lg bg-coolgray-10 p-2">
        <span className="guide-rise block h-1.5 w-full rounded-full bg-coolgray-30" style={timing(reviewAt)} />
        <span className="guide-rise block h-1.5 w-2/3 rounded-full bg-coolgray-30" style={timing(reviewAt + 150)} />
      </div>
      <div className="mt-2 flex items-center gap-2 text-[11px] text-coolgray-60">
        🕘 영업시간
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-coolgray-10">
          <span className="guide-fill block h-full bg-primary-60/50" style={timing(editAt + 300, 700)} />
        </span>
        {pointBadge(timing(editAt + 1100), '+100P')}
      </div>
    </div>
  );
}

// 6. 지도 버튼: 내 위치 버튼을 누르면 파란 점이 뜨고, 학교 버튼이 눌리며, 오른쪽 위 ? 버튼이 깜빡인다.
function Controls() {
  const locateAt = 600;
  const schoolAt = 1700;
  return (
    <MapBoard>
      {/* 위쪽 칩 줄 자리 */}
      <span className="absolute top-3 left-2.5 flex gap-1.5">
        <span className="h-6 w-10 rounded-full bg-white shadow-sm" />
        <span className="h-6 w-12 rounded-full bg-white shadow-sm" />
        <span className="h-6 w-12 rounded-full bg-white shadow-sm" />
      </span>
      <span className="absolute top-2.5 right-2.5">
        <span className="guide-pulse block" style={timing(schoolAt + 700)}>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-coolgray-90 shadow-md">
            <Help className="h-5 w-5" />
          </span>
        </span>
      </span>
      <span className="absolute top-[56%] left-[36%] -translate-x-1/2 -translate-y-1/2">
        <span className="guide-pop relative flex h-5 w-5 items-center justify-center" style={timing(locateAt + 400)}>
          <span className="absolute inset-0 rounded-full bg-[#3b82f6]/40 motion-safe:animate-ping" />
          <span className="h-4 w-4 rounded-full border-[3px] border-white bg-[#3b82f6] shadow-md" />
        </span>
      </span>
      <span className="absolute right-2.5 bottom-14">
        <Tap at={locateAt}>
          <Swap
            at={locateAt + 300}
            before={
              <RoundButton>
                <Locate className="h-5 w-5" />
              </RoundButton>
            }
            after={
              <RoundButton className="text-[#3b82f6]">
                <Locate className="h-5 w-5" />
              </RoundButton>
            }
          />
        </Tap>
      </span>
      <PeekSheet>
        <SheetPill>
          <Bookmark className="h-3.5 w-3.5" />
          북마크
        </SheetPill>
        <SheetPill filled>
          <Plus className="h-3.5 w-3.5" />
          장소 등록
        </SheetPill>
        <Tap at={schoolAt}>
          <SheetPill>
            <School className="h-3.5 w-3.5" />
            학교
          </SheetPill>
        </Tap>
      </PeekSheet>
    </MapBoard>
  );
}

const ILLUSTRATIONS: Record<TMapGuideIllustration, ComponentType> = {
  intro: Intro,
  filter: Filter,
  hiddenGem: HiddenGem,
  register: Register,
  review: Review,
  controls: Controls,
};

export default function MapGuideIllustration({ kind }: { kind: TMapGuideIllustration }) {
  const Illustration = ILLUSTRATIONS[kind];
  return <Illustration />;
}
