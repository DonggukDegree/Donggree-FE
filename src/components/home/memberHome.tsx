/**
 * [새 홈] 로그인 회원의 하루를 모은 화면
 * 시간대에 따라 배경과 말이 바뀐다. 졸업 카드는 학생에게만 보이고, 조회에 실패한 카드는 숨기거나 바로가기만 남긴다.
 */
import '@/components/home/memberHome.css';

import { type ReactNode, useCallback, useEffect, useState } from 'react';

import { AcademicEventCard, ReadingRoomCards, WeatherCard } from '@/components/home/campusCards';
import HomeCharacter from '@/components/home/homeCharacter';
import IssueCard from '@/components/home/issueCard';
import MealCard from '@/components/home/mealCard';
import {
  ClubCard,
  FenceCard,
  GraduationCard,
  MysteryCard,
  SemesterCard,
  type TCardSize,
} from '@/components/home/memberHomeCards';
import useCampusToday from '@/hooks/campus/useCampusToday';
import { useClubs } from '@/hooks/club/useClubQueries';
import { useEscalators } from '@/hooks/commute/useEscalators';
import useFenceStatistics from '@/hooks/fence/useFenceStatistics';
import useClock from '@/hooks/home/useClock';
import useDayTime from '@/hooks/home/useDayTime';
import useSemesterDday from '@/hooks/home/useSemesterDday';
import useMysteryToday from '@/hooks/mystery/useMysteryToday';
import useInstallGuide from '@/hooks/pwa/useInstallGuide';
import useReportSummary from '@/hooks/report/useReportSummary';
import useUserReports from '@/hooks/report/useUserReports';
import useSurveyPrompt from '@/hooks/survey/useSurveyPrompt';
import type { TClubListParams } from '@/types/club/TClub';
import type { TMysteryToday } from '@/types/mystery/TMystery';
import type { TUserInfo } from '@/types/user/TGetUserInfo';
import { EMPTY_CLUB_FILTERS, getRecruitmentBadge } from '@/utils/club/club';
import { getErrorStatus } from '@/utils/error';
import { hasSeenMystery, saveSeenMystery } from '@/utils/home/characterMemory';
import { getCharacterPlan } from '@/utils/home/characterPlan';
import { readHomeNow, splitHomeNow } from '@/utils/home/homeNow';
import { finishHomeShell } from '@/utils/home/homeShell';
import { getDdayBadge, toDateKey } from '@/utils/home/semesterDday';

const CLOSING_CLUBS: TClubListParams = {
  filters: { ...EMPTY_CLUB_FILTERS, recruitmentStatuses: ['OPEN'] },
  sort: 'DEADLINE',
  favoriteIds: null,
};

const MYSTERY_TEXT: Record<TMysteryToday['status'], string> = {
  NOT_STARTED: '오늘의 사건이 기다려요',
  IN_PROGRESS: '풀던 사건이 남아 있어요',
  WON: '오늘의 범인을 찾았어요',
  LOST: '내일 새 사건이 열려요',
};

// 졸업 카드가 없는 회원의 디데이 카드 수별 폭
const REST_SIZES: Record<number, TCardSize> = { 1: 'is-wide', 2: '', 3: 'is-small' };

export default function MemberHome({ user }: { user: TUserInfo }) {
  useSurveyPrompt();
  useInstallGuide();
  useEffect(() => {
    finishHomeShell();
  }, []);
  const time = useDayTime();
  const semester = useSemesterDday();
  const [now] = useState(() => new Date());
  const isStudent = user.memberType === 'STUDENT' || user.memberType === 'SUPER_ADMIN';

  const reports = useUserReports(isStudent);
  const summary = useReportSummary(isStudent && reports.isSuccess);
  const needsTranscript = isStudent && reports.isError && getErrorStatus(reports.error) === 404;
  const escalators = useEscalators();
  const hasIssue = !escalators.isError && escalators.data?.length !== 0;
  const { data: campus, isPending: isCampusPending } = useCampusToday();
  const today = toDateKey(now);
  const nextEventDate = campus?.events.find((event) => event.startsOn >= today)?.startsOn;
  const nextEvents = campus?.events.filter((event) => event.startsOn === nextEventDate) ?? [];
  const mystery = useMysteryToday();
  const { data: fence } = useFenceStatistics(mystery.memberId);
  const { clubs } = useClubs(CLOSING_CLUBS);
  const dueClubs = clubs.filter((club) => club.recruitment?.endsAt && !club.recruitment.alwaysOpen);
  // 마감 임박순이므로 첫 동아리와 남은 날이 같은 동아리만 함께 보여 준다.
  const closingBadge = dueClubs[0] && getRecruitmentBadge(dueClubs[0].recruitment, now);
  const closingClubs = dueClubs.filter((club) => getRecruitmentBadge(club.recruitment, now) === closingBadge);

  const status = mystery.data?.status;
  const gameDate = mystery.data?.gameDate ?? '';
  const graduationState = needsTranscript
    ? 'needsTranscript'
    : summary.data
      ? 'ready'
      : reports.isError || summary.isError
        ? 'unavailable'
        : 'loading';

  const { date, hour } = splitHomeNow(useClock(readHomeNow));
  const [seenMystery, setSeenMystery] = useState<string | null>(null);
  const plan = getCharacterPlan({
    date,
    hour,
    weather: campus?.weather,
    fineDust: campus?.fineDust,
    events: campus?.events,
    hasGraduated: summary.data?.summary.graduated,
    // 이번 방문에 처음 보여주는 중이면 나갈 때까지 유지한다.
    hasSolvedMystery: status === 'WON' && (seenMystery === gameDate || !hasSeenMystery(gameDate)),
  });
  const handleMysterySeen = useCallback(() => {
    saveSeenMystery(gameDate);
    setSeenMystery(gameDate);
  }, [gameDate]);

  const ddayCards: ((size: TCardSize) => ReactNode)[] = [];
  if (semester) {
    const { title, date: names, badge } = semester;
    ddayCards.push((size) => <SemesterCard key="semester" title={title} badge={badge} names={[names]} size={size} />);
  }
  if (nextEventDate) {
    const badge = getDdayBadge(today, nextEventDate);
    ddayCards.push((size) => <AcademicEventCard key="event" events={nextEvents} badge={badge} size={size} />);
  }
  if (closingBadge) {
    const badge = closingBadge.replace('마감 ', '');
    ddayCards.push((size) => <ClubCard key="club" clubs={closingClubs} badge={badge} size={size} />);
  }
  // 학생은 디데이 두 개를 졸업 카드 옆에, 남은 하나를 게임 옆에 쌓는다. 졸업 카드가 없으면 한 줄에 모은다.
  const besideGraduation = isStudent ? ddayCards.slice(0, 2) : [];
  const restCards = ddayCards.slice(besideGraduation.length);
  const isGameStacked = isStudent && restCards.length === 1;

  return (
    <main className="member-home" data-time={time}>
      <div className="member-sky" aria-hidden="true" />
      <h1 className="sr-only">홈</h1>
      <div className="member-home-content">
        <div className="member-character-slot max-lg:mb-13 max-lg:min-h-70">
          <HomeCharacter
            key={plan.slot}
            plan={plan}
            month={Number(date.slice(5, 7))}
            isReady={!isCampusPending && !mystery.isPending && (!isStudent || graduationState !== 'loading')}
            needsTranscript={needsTranscript}
            hasOpenMystery={status === 'NOT_STARTED' || status === 'IN_PROGRESS'}
            onMysterySeen={handleMysterySeen}
          />
        </div>
        {/* 줄과 묶음은 넓은 화면에서만 쓴다. 좁은 화면에서는 카드가 한 판에 이어진다. */}
        <div className="member-cards">
          <div className="member-row">
            {campus?.weather && (
              <WeatherCard weather={campus.weather} fineDust={campus.fineDust} now={now} isWide={!hasIssue} />
            )}
            {escalators.data && hasIssue && <IssueCard escalators={escalators.data} isWide={!campus?.weather} />}
            {isStudent && (
              <GraduationCard
                report={summary.data}
                state={graduationState}
                size={besideGraduation.length > 0 ? 'is-main is-tall' : 'is-wide'}
              />
            )}
            {ddayCards.length > 0 && (
              <div className={`member-ddays ${isStudent ? '' : 'is-wide'}`}>
                {besideGraduation.map((card) => card(besideGraduation.length === 1 ? 'is-side is-tall' : 'is-side'))}
                {!isStudent && restCards.map((card) => card(REST_SIZES[restCards.length] ?? 'is-small'))}
              </div>
            )}
          </div>
          {campus && (campus.cafeterias.length > 0 || campus.readingRooms.length > 0) && (
            <div className="member-row">
              <MealCard cafeterias={campus.cafeterias} />
              {campus.readingRooms.length > 0 && (
                <div className="member-rooms">
                  <ReadingRoomCards rooms={campus.readingRooms} />
                </div>
              )}
            </div>
          )}
          <div className="member-row member-games">
            <MysteryCard
              text={status ? MYSTERY_TEXT[status] : '범인을 추리해 보세요'}
              size={isGameStacked ? 'is-tall' : ''}
            />
            <FenceCard
              text={
                fence?.currentStreak
                  ? `${fence.currentStreak}일 연속 완성 ${fence.solvedToday ? '성공' : '중'}`
                  : '한 판 풀어 볼까요?'
              }
            />
            {isGameStacked && restCards[0]?.('')}
          </div>
        </div>
      </div>
    </main>
  );
}
