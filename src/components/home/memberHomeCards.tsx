/** [새 홈] 카드 모음. 졸업 현황, 개강과 종강 디데이, 미니 게임, 마감이 가까운 동아리는 실제 데이터를 쓴다. */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import FenceGameIcon from '@/assets/games/fenceGame.svg?react';
import MysteryGameIcon from '@/assets/games/mysteryGame.svg?react';
import type { THomeCard } from '@/constants/analytics';
import type { TGetReportSummaryResult } from '@/types/report/TGetReportSummary';
import { trackEvent } from '@/utils/analytics/analytics';

/** 카드 폭과 높이. 빈 문자열은 반 칸이다(memberHome.css). */
export type TCardSize = '' | 'is-small' | 'is-tall' | 'is-side' | 'is-side is-tall' | 'is-main is-tall' | 'is-wide';

interface IHomeCardProps {
  to: string;
  card: THomeCard;
  size?: TCardSize;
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
    <span className="relative m-auto block h-27 w-27">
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
        <span className="text-[30px] font-bold tracking-tight tabular-nums">{rate}</span>
        <span className="mt-2 ml-0.5 text-[14px]">%</span>
      </span>
    </span>
  );
}

/** summary가 없을 때: 불러오는 중이면 자리만, 성적표가 없으면 올리기 안내, 그 밖에는 리포트로 가는 문구. */
export function GraduationCard({
  report,
  state,
  size,
}: {
  report?: TGetReportSummaryResult;
  state: 'loading' | 'needsTranscript' | 'unavailable' | 'ready';
  size: TCardSize;
}) {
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
        <span className="member-card-main my-auto text-center">{text}</span>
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

interface IDdayBodyProps {
  title: string;
  badge: string;
  names: string[]; // 같은 날이면 여러 개
}

/** 개강, 학사일정, 동아리 마감이 같은 모양을 쓴다. 이름은 두 줄까지 적고 나머지는 수로 줄인다. */
export function DdayBody({ title, badge, names }: IDdayBodyProps) {
  const [first, second] = names;
  return (
    <>
      <h2>{title}</h2>
      <span className="member-card-dday text-primary-90">{badge}</span>
      <span className="mt-auto text-[13px] leading-4.5">
        <span className={second ? 'block truncate' : 'line-clamp-2'}>{first}</span>
        {second && (
          <span className="flex gap-1">
            <span className="truncate">{second}</span>
            {names.length > 2 && <span className="shrink-0">외 {names.length - 2}개</span>}
          </span>
        )}
      </span>
    </>
  );
}

/** 종강 또는 개강까지 남은 날. 이동할 화면이 없어 누를 수 없는 카드다. */
export function SemesterCard({ size, ...body }: IDdayBodyProps & { size: TCardSize }) {
  return (
    <section className={`surface member-card ${size}`}>
      <DdayBody {...body} />
    </section>
  );
}

/** 가장 먼저 마감하는 날의 동아리. 하나면 상세로, 여럿이면 마감 임박순 목록으로 간다. */
export function ClubCard({
  clubs,
  badge,
  size,
}: {
  clubs: { id: number; name: string }[];
  badge: string;
  size: TCardSize;
}) {
  const [first, ...others] = clubs;
  return (
    <HomeCard to={first && !others.length ? `/clubs/${first.id}` : '/clubs?view=closing'} card="club" size={size}>
      <DdayBody title="동아리 마감" badge={badge} names={clubs.map(({ name }) => name)} />
    </HomeCard>
  );
}

/** 그림은 오른쪽 아래에 둔다. 큰 카드면 그림도 커진다. */
export function MysteryCard({ text, size }: { text: string; size: TCardSize }) {
  return (
    <HomeCard to="/mystery" card="mystery" size={size}>
      <h2>정각원의 비밀</h2>
      <span className="member-card-main">{text}</span>
      <MysteryGameIcon
        aria-hidden="true"
        className={`member-card-art mt-auto self-end ${size ? 'h-28 w-28' : 'h-16 w-16'}`}
      />
    </HomeCard>
  );
}

export function FenceCard({ text }: { text: string }) {
  return (
    <HomeCard to="/slitherlink" card="fence">
      <h2>울타리치기</h2>
      <span className="member-card-main">{text}</span>
      <FenceGameIcon aria-hidden="true" className="member-card-art mt-auto h-11 w-11 self-end" />
    </HomeCard>
  );
}
