/**
 * [새 홈] 로그인 회원의 하루를 모은 화면
 * 시간대에 따라 배경과 말이 바뀐다. 졸업 카드는 학생에게만 보이고, 조회에 실패한 카드는 숨기거나 바로가기만 남긴다.
 */
import '@/components/home/memberHome.css';

import { useEffect, useState } from 'react';

import { AcademicEventCard, MealCard, ReadingRoomCards, WeatherCard } from '@/components/home/campusCards';
import HomeCharacter from '@/components/home/homeCharacter';
import IssueCards from '@/components/home/issueCard';
import { ClubCard, FenceCard, GraduationCard, MysteryCard, SemesterCard } from '@/components/home/memberHomeCards';
import useCampusToday from '@/hooks/campus/useCampusToday';
import { useClubs } from '@/hooks/club/useClubQueries';
import { useEscalators } from '@/hooks/commute/useEscalators';
import useFenceStatistics from '@/hooks/fence/useFenceStatistics';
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
import { getCharacterLines, getCharacterStage } from '@/utils/home/homeCharacter';
import { finishHomeShell } from '@/utils/home/homeShell';
import { toDateKey } from '@/utils/home/semesterDday';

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
  const { data: campus } = useCampusToday();
  const nextEvent = campus?.events.find((event) => event.startsOn >= toDateKey(now));
  const mystery = useMysteryToday();
  const { data: fence } = useFenceStatistics(mystery.memberId);
  const { clubs } = useClubs(CLOSING_CLUBS);
  const closingClub = clubs.find((club) => club.recruitment?.endsAt && !club.recruitment.alwaysOpen);

  const status = mystery.data?.status;
  const lines = getCharacterLines({
    time,
    needsTranscript,
    hasOpenMystery: status === 'NOT_STARTED' || status === 'IN_PROGRESS',
  });
  const graduationState = needsTranscript
    ? 'needsTranscript'
    : summary.data
      ? 'ready'
      : reports.isError || summary.isError
        ? 'unavailable'
        : 'loading';

  const ddayCards = [
    nextEvent && <AcademicEventCard key="event" event={nextEvent} now={now} />,
    closingClub && (
      <ClubCard
        key="club"
        id={closingClub.id}
        name={closingClub.name}
        badge={getRecruitmentBadge(closingClub.recruitment, now).replace('마감 ', '')}
      />
    ),
  ].filter(Boolean);
  const hasRooms =
    campus?.readingRooms.some(({ library }) => library === 'LAW') &&
    campus.readingRooms.some(({ library }) => library === 'CENTRAL');
  // 디데이 카드 하나는 중앙도서관 아래 빈칸에 들어간다. 하나가 남으면 게임 둘이 작은 칸으로 그 옆을 채운다.
  const isGameMini = ddayCards.length - (hasRooms ? 1 : 0) === 1;
  // 성적표를 확인하기 전에 처음 단계가 잠깐 보였다가 바뀌지 않도록 기다린다.
  const isStageReady = !isStudent || !reports.isPending;

  return (
    <main className="member-home" data-time={time}>
      <div className="member-sky" aria-hidden="true" />
      <h1 className="sr-only">홈</h1>
      <div className="member-home-content">
        <div className="member-character-slot max-lg:mb-13 max-lg:min-h-70">
          {isStageReady && (
            <HomeCharacter
              stage={getCharacterStage(isStudent, reports.data?.meta.completedSemesters)}
              time={time}
              lines={lines}
            />
          )}
        </div>
        <div className="member-cards">
          {semester && <SemesterCard {...semester} isWide={!campus?.weather} />}
          {campus?.weather && <WeatherCard weather={campus.weather} isWide={!semester} />}
          {isStudent && <GraduationCard report={summary.data} state={graduationState} isWide={!hasIssue} />}
          {escalators.data && <IssueCards escalators={escalators.data} />}
          {campus && hasRooms && (
            <ReadingRoomCards rooms={campus.readingRooms} isCentralTall={ddayCards.length === 0} />
          )}
          {hasRooms && ddayCards[0]}
          {campus && <MealCard cafeterias={campus.cafeterias} />}
          {hasRooms ? ddayCards[1] : ddayCards}
          <MysteryCard
            text={status ? MYSTERY_TEXT[status] : '범인을 추리해 보세요'}
            isNew={status === 'NOT_STARTED' || status === 'IN_PROGRESS'}
            isMini={isGameMini}
          />
          <FenceCard
            text={
              fence?.currentStreak
                ? `${fence.currentStreak}일 연속 완성 ${fence.solvedToday ? '성공' : '중'}`
                : '한 판 풀어 볼까요?'
            }
            isNew={fence?.solvedToday === false}
            isMini={isGameMini}
          />
        </div>
      </div>
    </main>
  );
}
