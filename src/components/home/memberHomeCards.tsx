/** [새 홈] 카드 모음. 졸업 현황, 개강과 종강 디데이, 미니 게임, 마감이 가까운 동아리는 실제 데이터를 쓴다. */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import FenceGameIcon from '@/assets/games/fenceGame.svg?react';
import MysteryGameIcon from '@/assets/games/mysteryGame.svg?react';
import type { THomeCard } from '@/constants/analytics';
import type { TGetReportSummaryResult } from '@/types/report/TGetReportSummary';
import { trackEvent } from '@/utils/analytics/analytics';

interface IHomeCardProps {
  title: string;
  to: string;
  card: THomeCard;
  isWide?: boolean;
  children: ReactNode;
}

function HomeCard({ title, to, card, isWide = false, children }: IHomeCardProps) {
  return (
    <Link
      to={to}
      onClick={() => trackEvent('home_card_click', { home_card: card })}
      className={`surface member-card ${isWide ? 'is-wide' : ''}`}
    >
      <h2>{title}</h2>
      {children}
    </Link>
  );
}

const AREA_LIMIT = 3;

/** summary가 없을 때: 불러오는 중이면 자리만, 성적표가 없으면 올리기 안내, 그 밖에는 리포트로 가는 문구. */
export function GraduationCard({
  report,
  state,
}: {
  report?: TGetReportSummaryResult;
  state: 'loading' | 'needsTranscript' | 'unavailable' | 'ready';
}) {
  if (state === 'needsTranscript') {
    return (
      <HomeCard title="졸업까지" to="/upload" card="graduation" isWide>
        <span className="member-card-main">성적표를 올리고 남은 학점을 확인하세요</span>
      </HomeCard>
    );
  }
  if (!report) {
    return (
      <HomeCard title="졸업까지" to="/graduation" card="graduation" isWide>
        <span className="member-card-main">
          {state === 'loading' ? '남은 학점을 세고 있어요' : '학업 리포트에서 확인하세요'}
        </span>
        <span className="member-card-sub">&nbsp;</span>
      </HomeCard>
    );
  }
  const { summary, areaOverviews } = report;
  const areas = areaOverviews.filter((area) => area.remainingCredits > 0).slice(0, AREA_LIMIT);
  const headline = summary.graduated
    ? '졸업 요건을 채웠어요'
    : summary.remainingCredits > 0
      ? `${summary.remainingCredits}학점 남았어요`
      : '확인할 요건이 남았어요';
  return (
    <HomeCard title="졸업까지" to="/graduation" card="graduation" isWide>
      <span className="member-card-row">
        <span className="member-card-big">{headline}</span>
        <span className="member-card-main text-primary-90">{summary.achievementRate}%</span>
      </span>
      <span className="member-card-track block">
        <span style={{ width: `${Math.min(100, Math.max(0, summary.achievementRate))}%` }} />
      </span>
      {areas.length > 0 && (
        <span className="member-card-sub">
          {areas.map((area) => `${area.courseTypeName} ${area.remainingCredits}학점`).join(', ')}
        </span>
      )}
    </HomeCard>
  );
}

/** 종강 또는 개강까지 남은 날. 이동할 화면이 없어 누를 수 없는 카드다. */
export function SemesterCard({ title, date, badge }: { title: string; date: string; badge: string }) {
  return (
    <section className="surface member-card is-wide">
      <h2>{title}</h2>
      <DdayBody name={date} badge={badge} isWide />
    </section>
  );
}

const GAME_ICON_CLASS = 'mt-auto h-15.5 w-15.5 self-end';

export function MysteryCard({ text }: { text: string }) {
  return (
    <HomeCard title="정각원의 비밀" to="/mystery" card="mystery">
      <span className="member-card-main">{text}</span>
      <MysteryGameIcon aria-hidden="true" className={GAME_ICON_CLASS} />
    </HomeCard>
  );
}

export function FenceCard({ text }: { text: string }) {
  return (
    <HomeCard title="울타리치기" to="/slitherlink" card="fence">
      <span className="member-card-main">{text}</span>
      <FenceGameIcon aria-hidden="true" className={GAME_ICON_CLASS} />
    </HomeCard>
  );
}

/** 이름과 남은 날. 넓은 카드는 한 줄, 반쪽 카드는 남은 날을 아래에 둔다. */
export function DdayBody({ name, badge, isWide }: { name: string; badge: string; isWide: boolean }) {
  return (
    <span className={isWide ? 'member-card-row' : 'flex flex-1 flex-col justify-between'}>
      <span className={`member-card-main min-w-0 ${isWide ? 'truncate' : 'line-clamp-2'}`}>{name}</span>
      <span className="member-card-big shrink-0 text-primary-90">{badge}</span>
    </span>
  );
}

/** 학사일정 카드와 한 줄에 놓이고, 학사일정이 없으면 한 줄을 다 쓴다. */
export function ClubCard({ id, name, badge, isWide }: { id: number; name: string; badge: string; isWide: boolean }) {
  return (
    <HomeCard title="곧 마감하는 동아리" to={`/clubs/${id}`} card="club" isWide={isWide}>
      <DdayBody name={name} badge={badge} isWide={isWide} />
    </HomeCard>
  );
}
