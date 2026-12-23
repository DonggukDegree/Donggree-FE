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
  size?: '' | 'is-mini' | 'is-square' | 'is-wide';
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

const RING_RADIUS = 42;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** 달성률 고리. 가운데에 비율을 적는다. */
function AchievementRing({ rate }: { rate: number }) {
  const filled = Math.min(100, Math.max(0, rate)) / 100;
  return (
    <span className="relative m-auto block h-24 w-24">
      <svg viewBox="0 0 96 96" aria-hidden="true" className="h-full w-full -rotate-90">
        <circle cx="48" cy="48" r={RING_RADIUS} fill="none" strokeWidth="10" className="stroke-primary-60/18" />
        <circle
          cx="48"
          cy="48"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${RING_LENGTH * filled} ${RING_LENGTH}`}
          className={filled > 0 ? 'stroke-primary-60' : 'stroke-transparent'}
        />
      </svg>
      <span className="member-card-big absolute inset-0 grid place-items-center">{rate}%</span>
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

interface IGameCardProps {
  text: string; // 오늘의 상태
  isNew: boolean; // 오늘 할 것이 남았으면 주황 점을 붙인다.
  isMini: boolean;
}

function GameCard({
  name,
  icon,
  text,
  isNew,
  isMini,
  ...link
}: IGameCardProps & { name: string; icon: ReactNode; to: string; card: THomeCard }) {
  if (isMini) {
    return (
      <HomeCard {...link} size="is-mini">
        <span className="relative">
          {icon}
          {isNew && (
            <span aria-hidden="true" className="absolute -top-0.5 -right-1.5 h-2.5 w-2.5 rounded-full bg-primary-60" />
          )}
        </span>
        <span className="mt-1 text-[11px] font-medium whitespace-nowrap">{name}</span>
        <span className="sr-only">{text}</span>
      </HomeCard>
    );
  }
  return (
    <HomeCard {...link}>
      <h2>{name}</h2>
      <span className="flex flex-1 items-center justify-between gap-2">
        <span className="text-[14px] leading-4.5 font-semibold">{text}</span>
        {icon}
      </span>
    </HomeCard>
  );
}

const GAME_ICON_CLASS = 'h-11 w-11 shrink-0';

export function MysteryCard(props: IGameCardProps) {
  const icon = <MysteryGameIcon aria-hidden="true" className={GAME_ICON_CLASS} />;
  return <GameCard {...props} name="정각원의 비밀" icon={icon} to="/mystery" card="mystery" />;
}

export function FenceCard(props: IGameCardProps) {
  const icon = <FenceGameIcon aria-hidden="true" className={GAME_ICON_CLASS} />;
  return <GameCard {...props} name="울타리치기" icon={icon} to="/slitherlink" card="fence" />;
}

/** 제목 오른쪽에 남은 날, 아래에 이름 */
export function DdayBody({ title, name, badge }: { title: string; name: string; badge: string }) {
  return (
    <>
      <h2>
        {title}
        <span className="text-[15px] font-semibold text-primary-90">{badge}</span>
      </h2>
      <span className="my-auto line-clamp-2 text-[14px] leading-4.5 font-semibold">{name}</span>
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
