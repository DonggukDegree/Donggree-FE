/**
 * [동아리] 사용 설명 단계별 그림
 * 공용 GuideModal 위쪽 칸에 들어간다. 단계에 들어올 때 한 번 재생되고, 강조 요소(승인 카드·활동 중 배지 등)만 계속 움직인다.
 * 버튼·배지는 실제 동아리 상세 화면과 같은 모양으로 그린다. 애니메이션 규칙은 guideModal.css.
 */
import type { ComponentType, ReactNode } from 'react';

import Pencil from '@/assets/icons/pencil.svg?react';
import Plus from '@/assets/icons/plus.svg?react';
import type { TClubGuideIllustration } from '@/constants/club';
import { guideTiming as timing } from '@/utils/guide';

// 1. 목적: 수상한·허위 동아리는 걸러지고 검증된 동아리만 남는다.
function Filter() {
  const cards = [
    { emoji: '🕶️', label: '수상한 목적', accepted: false, delay: 500 },
    { emoji: '🎸', label: '검증된 동아리', accepted: true, delay: 1500 },
    { emoji: '👻', label: '허위 동아리', accepted: false, delay: 1000 },
  ];
  return (
    <div className="flex items-end justify-center gap-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`relative ${card.accepted ? '' : 'guide-reject'}`}
          style={card.accepted ? undefined : timing(card.delay + 250)}
        >
          <div
            className={`flex w-20 flex-col items-center gap-1.5 rounded-xl bg-white px-2 py-3 shadow-sm ${card.accepted ? 'guide-pulse' : ''}`}
            style={card.accepted ? timing(card.delay + 450) : undefined}
          >
            <span className="text-[28px] leading-none">{card.emoji}</span>
            <span className="break-keep text-center text-[11px] text-coolgray-90">{card.label}</span>
            {card.accepted && (
              <span
                className="guide-pop absolute inset-0 rounded-xl ring-2 ring-primary-60"
                style={timing(card.delay)}
              />
            )}
          </div>
          <span
            className={`guide-pop absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold text-white ${card.accepted ? 'bg-chip-green' : 'bg-chip-red'}`}
            style={timing(card.delay)}
          >
            {card.accepted ? '✓' : '✕'}
          </span>
        </div>
      ))}
    </div>
  );
}

// 2. 검증 과정: 학생 인증 → 관리자 확인 → 연락처 확인 → 승인이 차례로 켜진다.
function Verify() {
  const steps = [
    { emoji: '🎓', label: '학생 인증' },
    { emoji: '🔍', label: '관리자 확인' },
    { emoji: '📞', label: '연락처 확인' },
    { emoji: '✅', label: '승인·게재' },
  ];
  const gap = 750;
  return (
    <div className="relative flex w-full max-w-80 justify-between px-2">
      <span className="absolute top-[21px] right-10 left-10 h-0.5 bg-coolgray-20" />
      <span
        className="guide-fill absolute top-[21px] right-10 left-10 h-0.5 bg-primary-60"
        style={timing(200, gap * (steps.length - 1))}
      />
      {steps.map((step, index) => (
        <div key={step.label} className="relative flex w-16 flex-col items-center gap-1.5">
          <span className={index === steps.length - 1 ? 'guide-pulse' : ''} style={timing(200 + gap * index + 400)}>
            <span
              className="guide-light flex h-11 w-11 items-center justify-center rounded-full border-2 border-primary-60 bg-primary-30 text-[20px]"
              style={timing(200 + gap * index)}
            >
              {step.emoji}
            </span>
          </span>
          <span className="guide-rise text-[11px] text-coolgray-90" style={timing(200 + gap * index)}>
            {step.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// 3. 등록 가능한 곳: 동국대생을 모집하는 여러 단체가 하나씩 나타난다.
function Kinds() {
  const kinds = [
    { emoji: '🏛️', label: '중앙동아리' },
    { emoji: '📚', label: '학과 소모임' },
    { emoji: '🤝', label: '연합 동아리' },
    { emoji: '🗳️', label: '학생자치기구' },
  ];
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="grid grid-cols-2 gap-2">
        {kinds.map((kind, index) => (
          <span
            key={kind.label}
            className="guide-pop flex items-center justify-center gap-1.5 rounded-full border border-primary-60 bg-white px-3 py-2 text-[13px] font-semibold text-coolgray-90 shadow-sm"
            style={timing(200 + index * 350)}
          >
            <span aria-hidden="true">{kind.emoji}</span>
            {kind.label}
          </span>
        ))}
      </div>
      <span className="guide-rise text-[12px] font-semibold text-primary-90" style={timing(1800)}>
        동국대생을 모집하는 곳이라면 어디든!
      </span>
    </div>
  );
}

// 4. 활동 확인: 활동 기간 막대가 차오르며 6개월마다 확인 점이 켜진다.
// 6개월 점 바로 아래 가운데에 갱신 아이콘, 그 아래에 '현재 활동 중' 배지가 뜬다.
function Active() {
  const checkpoints = ['등록', '6개월', '12개월'];
  const gap = 1000;
  const doneAt = 200 + gap * (checkpoints.length - 1);
  return (
    <div className="flex w-full max-w-72 flex-col items-center px-5">
      <div className="relative w-full">
        <div className="h-2 rounded-full bg-coolgray-20" />
        <div
          className="guide-fill absolute inset-0 h-2 rounded-full bg-chip-green"
          style={timing(200, gap * (checkpoints.length - 1))}
        />
        {checkpoints.map((label, index) => (
          <div
            key={label}
            className="absolute top-1 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: `${(index / (checkpoints.length - 1)) * 100}%` }}
          >
            <span
              className="guide-pop flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-chip-green text-[10px] text-white shadow-sm"
              style={timing(200 + gap * index)}
            >
              ✓
            </span>
            <span className="absolute top-6 text-[11px] whitespace-nowrap text-coolgray-60">{label}</span>
          </div>
        ))}
      </div>
      <div className="mt-10 flex flex-col items-center gap-2.5">
        <span className="guide-pop" style={timing(200 + gap)}>
          <span className="guide-spin block text-[20px] leading-none">🔄</span>
        </span>
        <span className="guide-pop" style={timing(doneAt + 300)}>
          <span
            className="guide-pulse block rounded-full bg-chip-green-bg px-3 py-1 text-[12px] font-semibold text-chip-green"
            style={timing(doneAt + 800)}
          >
            현재 활동 중
          </span>
        </span>
      </div>
    </div>
  );
}

// 5. 등록 방법: 등록 양식이 채워질수록 신뢰도가 오르고 '승인' 도장이 찍힌다.
function Register() {
  const lines = ['100%', '82%', '92%', '64%'];
  const gap = 400;
  return (
    <div className="relative w-52 rounded-xl bg-white p-3 shadow-sm">
      <p className="text-[11px] font-semibold text-coolgray-90">신규 동아리 등록</p>
      {lines.map((width, index) => (
        <div key={width} className="mt-2 h-2 rounded-full bg-coolgray-10">
          <div
            className="guide-fill h-full rounded-full bg-primary-60/50"
            style={{ width, ...timing(300 + gap * index, 450) }}
          />
        </div>
      ))}
      <div className="mt-3 flex items-center gap-2 text-[10px] text-coolgray-60">
        신뢰도
        <div className="h-1.5 flex-1 rounded-full bg-coolgray-10">
          <div className="guide-fill h-full rounded-full bg-chip-green" style={timing(300, gap * lines.length)} />
        </div>
      </div>
      <span
        className="guide-pop absolute -right-5 -bottom-3 rotate-[-12deg] rounded-md border-2 border-chip-green bg-white px-2 py-0.5 text-[13px] font-bold text-chip-green"
        style={timing(300 + gap * lines.length + 300)}
      >
        승인 ✓
      </span>
    </div>
  );
}

// 실제 동아리 상세의 원형 테두리 버튼(수정 펜·모집 등록 +)과 같은 모양. 정해진 때에 눌리며 물결이 퍼진다.
function DetailIconButton({ pressAt, children }: { pressAt: number; children: ReactNode }) {
  return (
    <span className="guide-press relative inline-flex" style={timing(pressAt)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-coolgray-30 bg-white text-coolgray-90">
        {children}
      </span>
      <span className="guide-ripple absolute inset-0 rounded-full bg-primary-60/40" style={timing(pressAt)} />
    </span>
  );
}

// 6. 정보 수정·모집 등록: 동아리 상세처럼 사진 아래 모집 배지와 펜·+ 버튼을 두고,
// 펜을 누르면 정보 줄이 다시 채워지고, +를 누르면 '모집 전' 배지가 '마감 D-7'로 바뀐다.
function Update() {
  const editAt = 600;
  const recruitAt = 2000;
  const badgeClass =
    'inline-flex items-center whitespace-nowrap rounded-[3px] px-2 py-1 text-body-xs font-semibold leading-none text-white';
  return (
    <div className="w-56 overflow-hidden rounded-xl bg-white shadow-sm">
      <div className="flex h-11 items-center justify-center bg-coolgray-10 text-[24px]">🎸</div>
      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between">
          <span className="relative inline-flex">
            <span className={`guide-pop bg-alert ${badgeClass}`} style={timing(recruitAt + 300)}>
              마감 D-7
            </span>
            <span
              className={`guide-fade-out absolute top-0 left-0 bg-[#7B61FF] ${badgeClass}`}
              style={timing(recruitAt + 150)}
            >
              모집 전
            </span>
          </span>
          <div className="flex gap-2">
            <DetailIconButton pressAt={editAt}>
              <Pencil className="h-4 w-4" />
            </DetailIconButton>
            <DetailIconButton pressAt={recruitAt}>
              <Plus className="h-4 w-4" />
            </DetailIconButton>
          </div>
        </div>
        <p className="text-[13px] font-bold text-coolgray-90">우리 밴드 동아리</p>
        <div className="h-2 w-full overflow-hidden rounded-full bg-coolgray-10">
          <div className="guide-fill h-full bg-primary-60/50" style={timing(editAt + 300, 700)} />
        </div>
        <div className="h-2 w-2/3 overflow-hidden rounded-full bg-coolgray-10">
          <div className="guide-fill h-full bg-primary-60/50" style={timing(editAt + 700, 500)} />
        </div>
      </div>
    </div>
  );
}

const ILLUSTRATIONS: Record<TClubGuideIllustration, ComponentType> = {
  filter: Filter,
  verify: Verify,
  kinds: Kinds,
  active: Active,
  register: Register,
  update: Update,
};

export default function ClubGuideIllustration({ kind }: { kind: TClubGuideIllustration }) {
  const Illustration = ILLUSTRATIONS[kind];
  return <Illustration />;
}
