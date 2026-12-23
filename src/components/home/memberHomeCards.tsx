/** [새 홈] 카드 모음. 졸업 현황, 개강과 종강 디데이, 미니 게임, 마감이 가까운 동아리는 실제 데이터를 쓴다. */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import FenceGameIcon from '@/assets/games/fenceGame.svg?react';
import MysteryGameIcon from '@/assets/games/mysteryGame.svg?react';
import type { THomeCard } from '@/constants/analytics';
import type { TGetReportSummaryResult } from '@/types/report/TGetReportSummary';
import { trackEvent } from '@/utils/analytics/analytics';

interface IHomeCardProps {
  to: string;
  card: THomeCard;
  size?: '' | 'is-square' | 'is-wide';
  children: ReactNode;
}

function HomeCard({ to, card, size = '', children }: IHomeCardProps) {
  return (
    <Link
      to={to}
      onClick={() => trackEvent('home_card_click', { home_card: card })}
      className={`surface member-card ${size}`}
    >
      {children}
    </Link>
  );
}

const RING_RADIUS = 46;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** 달성률 고리. 가운데에 비율을 적는다. */
function AchievementRing({ rate }: { rate: number }) {
  const filled = Math.min(100, Math.max(0, rate)) / 100;
  const circle = { cx: 50, cy: 50, r: RING_RADIUS, fill: 'none', strokeWidth: 6 };
  return (
    <span className="relative m-auto block h-25 w-25">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="h-full w-full -rotate-90 overflow-visible">
        <defs>
          <linearGradient id="achievement-ring" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc37d" />
            <stop offset="1" stopColor="#ff8a3d" />
          </linearGradient>
        </defs>
        <circle {...circle} className="stroke-primary-60/12" />
        {filled > 0 && (
          <circle
            {...circle}
            stroke="url(#achievement-ring)"
            strokeLinecap="round"
            strokeDasharray={`${RING_LENGTH * filled} ${RING_LENGTH}`}
          />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="text-[26px] font-semibold tracking-tight tabular-nums">{rate}</span>
        <span className="mt-1.5 ml-0.5 text-[13px]">%</span>
      </span>
    </span>
  );
}

/** summary가 없을 때: 불러오는 중이면 자리만, 성적표가 없으면 올리기 안내, 그 밖에는 리포트로 가는 문구. */
export function GraduationCard({
  report,
  state,
  isWide,
}: {
  report?: TGetReportSummaryResult;
  state: 'loading' | 'needsTranscript' | 'unavailable' | 'ready';
  isWide: boolean;
}) {
  const size = isWide ? 'is-wide' : 'is-square';
  if (state === 'needsTranscript' || !report) {
    const text = {
      needsTranscript: '성적표를 올리고 남은 학점을 확인하세요',
      loading: '남은 학점을 세고 있어요',
      unavailable: '학업 리포트에서 확인하세요',
      ready: '',
    }[state];
    return (
      <HomeCard to={state === 'needsTranscript' ? '/upload' : '/graduation'} card="graduation" size={size}>
        <h2>졸업까지</h2>
        <span className="member-card-main my-auto">{text}</span>
      </HomeCard>
    );
  }
  const { graduated, remainingCredits, achievementRate } = report.summary;
  return (
    <HomeCard to="/graduation" card="graduation" size={size}>
      <h2>졸업까지</h2>
      <AchievementRing rate={achievementRate} />
      <span className="member-card-main text-center">
        {graduated
          ? '요건을 채웠어요'
          : remainingCredits > 0
            ? `${remainingCredits}학점 남았어요`
            : '확인할 요건이 남았어요'}
      </span>
    </HomeCard>
  );
}

/** 종강 또는 개강까지 남은 날. 이동할 화면이 없어 누를 수 없는 카드다. 날씨가 없으면 한 줄을 다 쓴다. */
export function SemesterCard({
  title,
  date,
  badge,
  isWide,
}: {
  title: string;
  date: string;
  badge: string;
  isWide: boolean;
}) {
  return (
    <section className={`surface member-card ${isWide ? 'is-wide' : 'is-mini'}`}>
      <h2>{title}</h2>
      <span className="member-card-big text-primary-90">{badge}</span>
      <span className="member-card-sub">{isWide ? date : date.replace(/ .요일$/, '')}</span>
    </section>
  );
}

/** 큰 정사각형이면 그림을 크게, 아니면 글 옆에 작게 둔다. */
export function MysteryCard({ text, isSquare }: { text: string; isSquare: boolean }) {
  return (
    <HomeCard to="/mystery" card="mystery" size={isSquare ? 'is-square' : ''}>
      <h2>정각원의 비밀</h2>
      <span className={`flex flex-1 justify-between gap-1 ${isSquare ? 'flex-col pt-0.5' : 'items-center'}`}>
        <span className={isSquare ? 'member-card-main' : 'text-[14px] leading-4.5 font-medium'}>{text}</span>
        <MysteryGameIcon aria-hidden="true" className={`shrink-0 ${isSquare ? 'h-22 w-22 self-end' : 'h-11 w-11'}`} />
      </span>
    </HomeCard>
  );
}

export function FenceCard({ text }: { text: string }) {
  return (
    <HomeCard to="/slitherlink" card="fence">
      <h2>울타리치기</h2>
      <span className="flex flex-1 items-center justify-between gap-1">
        <span className="text-[14px] leading-4.5 font-medium text-balance">{text}</span>
        <FenceGameIcon aria-hidden="true" className="h-11 w-11 shrink-0" />
      </span>
    </HomeCard>
  );
}

/** 제목 오른쪽에 남은 날, 아래에 이름 */
export function DdayBody({ title, name, badge }: { title: string; name: string; badge: string }) {
  return (
    <>
      <h2>
        {title}
        <span className="text-[14px] font-semibold text-primary-90">{badge}</span>
      </h2>
      <span className="my-auto line-clamp-2 text-[14px] leading-4.5 font-medium">{name}</span>
    </>
  );
}

export function ClubCard({ id, name, badge }: { id: number; name: string; badge: string }) {
  return (
    <HomeCard to={`/clubs/${id}`} card="club">
      <DdayBody title="마감 임박 동아리" name={name} badge={badge} />
    </HomeCard>
  );
}
