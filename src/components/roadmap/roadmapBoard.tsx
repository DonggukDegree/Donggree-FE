/**
 * [수강 로드맵] 화면 본문
 * 위에는 졸업까지 남은 학점, 아래에는 남은 요건(PC 왼쪽, 모바일 아래)과 가로로 넘기는 학기 카드를 둔다.
 * 계획은 바꿀 때마다 자동으로 저장되고, 학업 리포트와 학업 정보에는 반영하지 않는다.
 */
import { type DragEvent, useEffect, useRef, useState } from 'react';

import RoadmapIcon from '@/assets/icons/roadmap.svg?react';
import SparklesIcon from '@/assets/icons/sparkles.svg?react';
import Button from '@/components/common/inputs/button';
import PageIcon from '@/components/common/pageIcon';
import CourseSheet from '@/components/roadmap/courseSheet';
import CreditMeter from '@/components/roadmap/creditMeter';
import { FreshmanDepartmentBar } from '@/components/roadmap/freshmanDepartment';
import RequirementTray from '@/components/roadmap/requirementTray';
import SemesterCard from '@/components/roadmap/semesterCard';
import SemesterSheet from '@/components/roadmap/semesterSheet';
import useCarouselHeight from '@/hooks/roadmap/useCarouselHeight';
import useIsWideScreen from '@/hooks/roadmap/useIsWideScreen';
import useRoadmapEditor from '@/hooks/roadmap/useRoadmapEditor';
import useRoadmapRecommendations from '@/hooks/roadmap/useRoadmapRecommendations';
import { useAuthStore } from '@/stores/authStore';
import type { TDepartmentChoice } from '@/types/department';
import type { TRoadmap } from '@/types/roadmap/TRoadmap';
import { trackRoadmapEntry } from '@/utils/analytics/roadmapJourney';
import { getMemberIdFromAccessToken } from '@/utils/auth/authRole';
import { semesterCredits, type TItemProgress, type TRoadmapProgress } from '@/utils/roadmap/requirement';
import { nextRegularSemester, seasonalOptions, semesterLabel } from '@/utils/roadmap/semester';

type TSheet = { type: 'course'; courseId: string } | { type: 'pick'; row: TItemProgress } | { type: 'seasonal' };
type TDragged = { type: 'item'; row: TItemProgress } | { type: 'course'; courseId: string };

const SCROLL_SETTLE_DELAY = 120;
const EDGE_WIDTH = 60;
const EDGE_STEP = 14;

const highlight = (text: string) => <b className="font-semibold text-primary-90">{text}</b>;

interface IRoadmapBoardProps {
  roadmap: TRoadmap;
  onChangeDepartment: (choice: TDepartmentChoice) => void; // 신입생만 쓴다
}

export default function RoadmapBoard({ roadmap, onChangeDepartment }: IRoadmapBoardProps) {
  // 학과 선택 직후에는 조회 없이 저장 응답으로 화면이 열리므로 본문에서 첫 진입을 기록한다.
  const owner = useAuthStore((state) => getMemberIdFromAccessToken(state.accessToken));
  const isFreshman = !!roadmap.freshman;
  useEffect(() => {
    if (isFreshman) trackRoadmapEntry(owner, true);
  }, [owner, isFreshman]);

  const editor = useRoadmapEditor(roadmap);
  const { plan, progress, goals, shortage, upcoming, evaluated } = editor;
  const { data: recommendations } = useRoadmapRecommendations();
  const isWide = useIsWideScreen();
  const [sheet, setSheet] = useState<TSheet | null>(null);
  const [active, setActive] = useState(upcoming);
  const [isTrayOver, setIsTrayOver] = useState(false);
  const dragged = useRef<TDragged | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<number | undefined>(undefined);

  const open = plan.semesters.filter((semester) => !editor.isPast(semester.id));
  const activeSemester = plan.semesters.some((semester) => semester.id === active) ? active : (open[0]?.id ?? upcoming);
  useCarouselHeight(carouselRef, meterRef, activeSemester, isWide);
  const nextRegular = nextRegularSemester(plan.semesters, upcoming);
  const opened = sheet?.type === 'course' ? plan.courses.find((course) => course.id === sheet.courseId) : undefined;

  const scrollToSemester = (id: string, behavior: ScrollBehavior = 'smooth') => {
    const carousel = carouselRef.current;
    const card = carousel?.querySelector<HTMLElement>(`[data-semester="${id}"]`);
    if (!carousel || !card) return;
    const padding = Number.parseFloat(getComputedStyle(carousel).paddingLeft);
    const left = carousel.scrollLeft + card.getBoundingClientRect().left - carousel.getBoundingClientRect().left;
    carousel.scrollTo({ left: left - padding, behavior });
  };
  // 지난 학기나 계절학기가 앞에 있어도 처음에는 다음 학기를 보여 준다.
  const showUpcoming = useRef(() => scrollToSemester(upcoming, 'instant'));
  useEffect(() => showUpcoming.current(), []);

  const addSemester = (id: string) => {
    editor.addSemester(id);
    setSheet(null);
    setActive(id);
    // 새 카드가 그려진 다음에 그 자리로 넘긴다.
    window.setTimeout(() => scrollToSemester(id));
  };
  // 모바일은 옆으로 넘겨 보고 있는 학기에 담는다.
  const handleCarouselScroll = () => {
    if (isWide) return;
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      const carousel = carouselRef.current;
      if (!carousel) return;
      const start = carousel.getBoundingClientRect().left;
      const distance = (card: HTMLElement) => Math.abs(card.getBoundingClientRect().left - start);
      const nearest = [...carousel.querySelectorAll<HTMLElement>('[data-semester]')].sort(
        (a, b) => distance(a) - distance(b),
      )[0];
      if (nearest?.dataset.semester) setActive(nearest.dataset.semester);
    }, SCROLL_SETTLE_DELAY);
  };

  const startDrag = (event: DragEvent, target: TDragged) => {
    dragged.current = target;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', '');
  };
  const endDrag = () => {
    dragged.current = null;
    setIsTrayOver(false);
  };
  // 끌고 있는 동안 양쪽 끝에 가까워지면 다음 학기가 보이도록 넘긴다.
  const scrollAtEdge = (event: DragEvent) => {
    const carousel = carouselRef.current;
    if (!carousel || !dragged.current) return;
    const { left, right } = carousel.getBoundingClientRect();
    if (event.clientX > right - EDGE_WIDTH) carousel.scrollLeft += EDGE_STEP;
    else if (event.clientX < left + EDGE_WIDTH) carousel.scrollLeft -= EDGE_STEP;
  };
  const dropOnSemester = (semesterId: string) => {
    const target = dragged.current;
    endDrag();
    if (target?.type === 'item') editor.addCourse(target.row, semesterId, 'drag');
    if (target?.type === 'course') editor.updateCourse(target.courseId, { semester: semesterId });
  };
  const dropOnTray = () => {
    const target = dragged.current;
    endDrag();
    if (target?.type === 'course') editor.removeCourse(target.courseId);
  };

  const meter = (
    <CreditMeter
      earned={evaluated.earnedCredits}
      planned={progress.planned}
      left={progress.left}
      target={evaluated.targetCredits}
    />
  );

  return (
    <div className="mx-auto w-full max-w-336 px-4 pt-6 pb-16 break-keep max-lg:[overflow-anchor:none] text-coolgray-90 lg:px-8 lg:pt-14 lg:pb-24">
      <div className="page-heading page-heading-below mb-7 flex flex-col items-center gap-4 motion-safe:animate-fade-in-up lg:mb-12 lg:gap-6">
        <RoadmapIcon aria-hidden className="h-10 w-10 shrink-0 lg:h-20 lg:w-20" />
        <h2 className="text-heading-4 lg:text-heading-2">
          <PageIcon name="roadmap" />
          나의 수강 로드맵
        </h2>
      </div>

      {roadmap.freshman && (
        <FreshmanDepartmentBar
          freshman={roadmap.freshman}
          onChange={(choice) => {
            editor.close();
            onChangeDepartment(choice);
          }}
        />
      )}

      <div className="motion-safe:animate-fade-in-up lg:mb-7 lg:flex lg:items-end lg:justify-between lg:gap-8">
        <p
          aria-live="polite"
          className="text-[22px] leading-7.5 font-medium tabular-nums max-lg:text-center redesign:max-lg:mt-3 redesign:text-left lg:text-[26px] lg:leading-9"
        >
          <Headline progress={progress} />
        </p>
        <div className="flex gap-2 max-lg:mt-3.5">
          {progress.left > 0 && (
            <Button className="min-h-12 px-5 max-lg:flex-1" onClick={editor.autofill}>
              <SparklesIcon aria-hidden className="mr-1.5 h-5 w-5 shrink-0" />
              남은 요건 자동으로 나누기
            </Button>
          )}
          {plan.courses.length > 0 && (
            <button
              type="button"
              onClick={editor.reset}
              className="min-h-12 cursor-pointer rounded-sm redesign:rounded-xl border border-coolgray-20 px-5 text-button-s only:flex-1"
            >
              초기화
            </button>
          )}
        </div>
      </div>

      {editor.failed && (
        <p role="alert" className="mt-3 text-body-s text-alert max-lg:text-center lg:mb-4">
          계획을 저장하지 못했어요.
          <button
            type="button"
            onClick={editor.retry}
            className="min-h-10 cursor-pointer px-2 font-semibold underline underline-offset-3"
          >
            다시 저장
          </button>
        </p>
      )}

      {/* 모바일은 아래 요건을 담는 동안에도 남은 학점이 보이도록 헤더 밑에 고정한다. */}
      <div
        ref={meterRef}
        className="sticky top-(--mobile-header,3.5rem) z-10 -mx-4 mb-4 border-b border-coolgray-20 bg-page px-4 pt-3.5 pb-3 motion-safe:animate-fade-in-up lg:static lg:mx-0 lg:mb-7 lg:border-0 lg:p-0"
      >
        {meter}
      </div>

      {evaluated.accuracyWarning && (
        <p className="mb-4 text-body-s text-coolgray-60 redesign:text-coolgray-90">
          일부 복수전공, 부전공, 편입 요건은 아직 반영하지 못해요. 학과 기준도 함께 확인해 주세요.
        </p>
      )}

      <div className="flex flex-col gap-4 motion-safe:animate-fade-in-up lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-5 xl:grid-cols-[344px_minmax(0,1fr)] xl:gap-7">
        <aside
          aria-label="남은 요건"
          onDragOver={(event) => {
            if (dragged.current?.type !== 'course') return;
            event.preventDefault();
            setIsTrayOver(true);
          }}
          onDragLeave={() => setIsTrayOver(false)}
          onDrop={dropOnTray}
          className={`rounded-lg redesign:rounded-3xl border bg-white max-lg:order-2 lg:sticky lg:top-20 lg:max-h-[calc(100vh-96px)] lg:overflow-y-auto lg:overscroll-contain ${
            isTrayOver ? 'border-primary-90' : 'border-coolgray-20'
          }`}
        >
          <RequirementTray
            editor={editor}
            activeSemester={activeSemester}
            isWide={isWide}
            onStepSemester={(step) => {
              const index = plan.semesters.findIndex((semester) => semester.id === activeSemester);
              const target = plan.semesters[index + step];
              if (target) scrollToSemester(target.id);
            }}
            onPick={(row) => setSheet({ type: 'pick', row })}
            onDragStart={(event, row) => startDrag(event, { type: 'item', row })}
            onDragEnd={endDrag}
          />
        </aside>

        <div className="min-w-0">
          {shortage > 0 && (
            <p role="status" className="mb-3 text-sm leading-5 font-medium text-alert tabular-nums">
              {editor.hasOpenSemester
                ? `목표 학점대로면 ${shortage}학점이 모자라요. 목표를 늘리거나 학기를 추가해 주세요.`
                : `아직 ${shortage}학점이 남았어요. 학기를 추가해 주세요.`}
            </p>
          )}
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            onDragOver={scrollAtEdge}
            className="flex snap-x snap-mandatory scroll-pl-4 items-start gap-3 overflow-x-auto overscroll-x-contain pb-3 max-lg:-mx-4 max-lg:overflow-y-hidden max-lg:px-4 max-lg:transition-[height] max-lg:duration-200 max-lg:ease-out max-lg:motion-reduce:transition-none lg:snap-none lg:scroll-pl-0 lg:gap-4 lg:pb-4"
          >
            {plan.semesters.map((semester) => (
              <SemesterCard
                key={semester.id}
                editor={editor}
                semesterId={semester.id}
                recommendations={recommendations}
                isWide={isWide}
                onOpenCourse={(courseId) => setSheet({ type: 'course', courseId })}
                onDragStart={(event, courseId) => startDrag(event, { type: 'course', courseId })}
                onDragEnd={endDrag}
                onDrop={dropOnSemester}
              />
            ))}
            <div className="flex shrink-0 basis-[min(84vw,340px)] snap-start flex-col items-center gap-1 lg:basis-45">
              {nextRegular && (
                <button
                  type="button"
                  onClick={() => addSemester(nextRegular)}
                  className="min-h-28 w-full cursor-pointer rounded-lg redesign:rounded-3xl border border-dashed border-coolgray-30 text-[15px] font-semibold text-coolgray-60 tabular-nums hover:border-primary-60 hover:text-primary-90"
                >
                  + {semesterLabel(nextRegular)} 추가
                </button>
              )}
              <button
                type="button"
                onClick={() => setSheet({ type: 'seasonal' })}
                className="min-h-11 cursor-pointer px-1 text-sm font-medium text-coolgray-60 underline underline-offset-3"
              >
                계절학기 추가
              </button>
            </div>
          </div>
        </div>
      </div>

      {opened && <CourseSheet course={opened} editor={editor} onClose={() => setSheet(null)} />}
      {sheet?.type === 'pick' && (
        <SemesterSheet
          title={`${sheet.row.item.name}, 언제 들을까요?`}
          options={open.map(({ id }) => ({ id, detail: `${semesterCredits(plan, id)} / ${goals[id]}학점` }))}
          emptyText="먼저 학기를 추가해 주세요."
          onSelect={(id) => {
            if (editor.addCourse(sheet.row, id, 'pick')) setSheet(null);
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.type === 'seasonal' && (
        <SemesterSheet
          title="어떤 계절학기를 추가할까요?"
          options={seasonalOptions(plan.semesters, editor.earliest).map((id) => ({ id, detail: '계절학기' }))}
          emptyText="추가할 수 있는 학기를 모두 넣었어요."
          onSelect={addSemester}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}

function Headline({ progress }: { progress: TRoadmapProgress }) {
  const { left, requiredLeft, onlyRequiredLeft } = progress;
  if (left === 0) return <>이대로 들으면 {highlight('학점 요건을 모두 채워요!')}</>;
  if (onlyRequiredLeft) return <>학점은 채웠지만 {highlight(`필수 ${requiredLeft}과목`)}이 남아요</>;
  return <>이대로 들으면 졸업까지 {highlight(`${left}학점`)} 남아요!</>;
}
