/**
 * [동아리] 사용 설명 단계별 그림
 * 단계마다 key로 새로 그려져 들어올 때 한 번 재생되고, 강조 요소(승인 카드·활동 중 배지 등)만 계속 움직인다.
 * 장식용이라 스크린 리더에는 숨기고, 내용은 아래 문구가 전한다. 애니메이션 규칙은 clubGuide.css.
 */
import '@/components/club/clubGuide.css';

import type { ComponentType, CSSProperties } from 'react';

import type { TClubGuideIllustration } from '@/constants/club';

// 순서대로 나타나게 할 지연(ms)과, 막대가 채워지는 시간(ms).
const timing = (delayMs: number, durationMs?: number) =>
  ({
    '--delay': `${delayMs}ms`,
    ...(durationMs === undefined ? {} : { '--duration': `${durationMs}ms` }),
  }) as CSSProperties;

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
          className={`relative ${card.accepted ? '' : 'club-guide-reject'}`}
          style={card.accepted ? undefined : timing(card.delay + 250)}
        >
          <div
            className={`flex w-20 flex-col items-center gap-1.5 rounded-xl bg-white px-2 py-3 shadow-sm ${card.accepted ? 'club-guide-pulse' : ''}`}
            style={card.accepted ? timing(card.delay + 450) : undefined}
          >
            <span className="text-[28px] leading-none">{card.emoji}</span>
            <span className="break-keep text-center text-[11px] text-coolgray-90">{card.label}</span>
            {card.accepted && (
              <span
                className="club-guide-pop absolute inset-0 rounded-xl ring-2 ring-primary-60"
                style={timing(card.delay)}
              />
            )}
          </div>
          <span
            className={`club-guide-pop absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold text-white ${card.accepted ? 'bg-chip-green' : 'bg-chip-red'}`}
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
        className="club-guide-fill absolute top-[21px] right-10 left-10 h-0.5 bg-primary-60"
        style={timing(200, gap * (steps.length - 1))}
      />
      {steps.map((step, index) => (
        <div key={step.label} className="relative flex w-16 flex-col items-center gap-1.5">
          <span
            className={index === steps.length - 1 ? 'club-guide-pulse' : ''}
            style={timing(200 + gap * index + 400)}
          >
            <span
              className="club-guide-light flex h-11 w-11 items-center justify-center rounded-full border-2 border-primary-60 bg-primary-30 text-[20px]"
              style={timing(200 + gap * index)}
            >
              {step.emoji}
            </span>
          </span>
          <span className="club-guide-rise text-[11px] text-coolgray-90" style={timing(200 + gap * index)}>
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
            className="club-guide-pop flex items-center justify-center gap-1.5 rounded-full border border-primary-60 bg-white px-3 py-2 text-[13px] font-semibold text-coolgray-90 shadow-sm"
            style={timing(200 + index * 350)}
          >
            <span aria-hidden="true">{kind.emoji}</span>
            {kind.label}
          </span>
        ))}
      </div>
      <span className="club-guide-rise text-[12px] font-semibold text-primary-90" style={timing(1800)}>
        동국대생을 모집하는 곳이라면 어디든!
      </span>
    </div>
  );
}

// 4. 활동 확인: 활동 기간 막대가 차오르며 6개월마다 확인 점이 켜지고, 끝에 '현재 활동 중'이 뜬다.
function Active() {
  const checkpoints = ['등록', '6개월', '12개월'];
  const gap = 1000;
  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-7 px-5">
      <div className="relative w-full">
        <div className="h-2 rounded-full bg-coolgray-20" />
        <div
          className="club-guide-fill absolute inset-0 h-2 rounded-full bg-chip-green"
          style={timing(200, gap * (checkpoints.length - 1))}
        />
        {checkpoints.map((label, index) => (
          <div
            key={label}
            className="absolute top-1 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: `${(index / (checkpoints.length - 1)) * 100}%` }}
          >
            <span
              className="club-guide-pop flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-chip-green text-[10px] text-white shadow-sm"
              style={timing(200 + gap * index)}
            >
              ✓
            </span>
            <span className="absolute top-6 text-[11px] whitespace-nowrap text-coolgray-60">{label}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span className="club-guide-spin text-[16px] leading-none">🔄</span>
        <span className="club-guide-pop" style={timing(200 + gap * (checkpoints.length - 1) + 300)}>
          <span
            className="club-guide-pulse block rounded-full bg-chip-green-bg px-3 py-1 text-[12px] font-semibold text-chip-green"
            style={timing(200 + gap * (checkpoints.length - 1) + 800)}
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
            className="club-guide-fill h-full rounded-full bg-primary-60/50"
            style={{ width, ...timing(300 + gap * index, 450) }}
          />
        </div>
      ))}
      <div className="mt-3 flex items-center gap-2 text-[10px] text-coolgray-60">
        신뢰도
        <div className="h-1.5 flex-1 rounded-full bg-coolgray-10">
          <div className="club-guide-fill h-full rounded-full bg-chip-green" style={timing(300, gap * lines.length)} />
        </div>
      </div>
      <span
        className="club-guide-pop absolute -right-5 -bottom-3 rotate-[-12deg] rounded-md border-2 border-chip-green bg-white px-2 py-0.5 text-[13px] font-bold text-chip-green"
        style={timing(300 + gap * lines.length + 300)}
      >
        승인 ✓
      </span>
    </div>
  );
}

// 6. 정보 수정·모집 등록: 연필이 정보를 고치고, + 버튼으로 '모집 중' 배지가 붙는다.
function Update() {
  return (
    <div className="relative w-44 rounded-xl bg-white p-2.5 shadow-sm">
      <div className="relative flex h-16 items-center justify-center rounded-lg bg-primary-30 text-[28px]">
        🎸
        <span
          className="club-guide-pop absolute top-1.5 left-1.5 rounded-full bg-primary-60 px-2 py-0.5 text-[10px] font-semibold text-white"
          style={timing(1600)}
        >
          모집 중
        </span>
      </div>
      <div className="mt-2 h-2 w-3/4 rounded-full bg-coolgray-20" />
      <div className="mt-1.5 h-2 w-1/2 overflow-hidden rounded-full bg-coolgray-10">
        <div className="club-guide-fill h-full bg-primary-60/50" style={timing(400, 1200)} />
      </div>
      <span className="club-guide-write absolute top-[78px] left-4 text-[18px] leading-none">✏️</span>
      <div className="absolute top-3 -right-5 flex flex-col gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[14px] shadow-md">✏️</span>
        <span className="club-guide-pulse" style={timing(1200)}>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-60 text-[18px] font-bold text-white shadow-md">
            +
          </span>
        </span>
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
  return (
    <div
      aria-hidden="true"
      className="flex h-44 w-full shrink-0 items-center justify-center overflow-hidden bg-primary-30/70 px-4"
    >
      <Illustration />
    </div>
  );
}
