/** [수강 로드맵] 학기 카드. 담은 학점과 목표를 보여 주고, 끌어온 과목을 받는다. */
import { type DragEvent, useRef, useState } from 'react';

import DragGrip from '@/components/roadmap/dragGrip';
import SemesterRecommendations from '@/components/roadmap/semesterRecommendations';
import { PROGRESS_GRADIENT } from '@/constants/progress';
import type { TRoadmapEditor } from '@/hooks/roadmap/useRoadmapEditor';
import type { TRoadmapCourse, TRoadmapRecommendations } from '@/types/roadmap/TRoadmap';
import { recommendedCourses, semesterNumber } from '@/utils/roadmap/recommendation';
import {
  courseResultOf,
  courseTypeName,
  parseRequirementKey,
  requirementLabel,
  semesterCredits,
} from '@/utils/roadmap/requirement';
import { isSeasonal, maxCreditsOf, semesterLabel } from '@/utils/roadmap/semester';

interface ISemesterCardProps {
  editor: TRoadmapEditor;
  semesterId: string;
  recommendations?: TRoadmapRecommendations; // 받기 전이거나 받지 못했으면 추천을 보이지 않는다
  isWide: boolean;
  onOpenCourse: (courseId: string) => void;
  onDragStart: (event: DragEvent, courseId: string) => void;
  onDragEnd: () => void;
  onDrop: (semesterId: string) => void;
}

export default function SemesterCard({
  editor,
  semesterId,
  recommendations,
  isWide,
  onOpenCourse,
  onDragStart,
  onDragEnd,
  onDrop,
}: ISemesterCardProps) {
  const [isOver, setIsOver] = useState(false);
  const { plan, goals, upcoming } = editor;
  const label = semesterLabel(semesterId);
  const courses = plan.courses.filter((course) => course.semester === semesterId);
  const credits = semesterCredits(plan, semesterId);
  const goal = goals[semesterId] ?? 0;
  const isPast = editor.isPast(semesterId);
  const removable = editor.canRemoveSemester(semesterId);
  const number = recommendations
    ? semesterNumber(plan, goals, semesterId, upcoming, recommendations.nextSemesterNumber)
    : null;
  const goalText =
    goal === 0 ? '쉬어가는 학기' : credits === goal ? '목표를 채웠어요!' : `목표까지 ${goal - credits}학점`;

  return (
    <div
      data-semester={semesterId}
      className="flex shrink-0 basis-[min(84vw,340px)] snap-start flex-col gap-3 lg:basis-66"
    >
      <section
        aria-label={`${label} 계획`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsOver(false);
          onDrop(semesterId);
        }}
        className={`flex flex-col overflow-hidden rounded-lg redesign:rounded-3xl border ${
          isOver ? 'border-primary-90 bg-primary-30' : 'border-coolgray-20 bg-white'
        }`}
      >
        <div className="border-b border-coolgray-10 px-4 pt-4 pb-3 tabular-nums">
          <div className="flex min-h-7 items-center justify-between">
            <h3 className="flex items-center gap-2 text-lg leading-6.5 font-bold">
              {label}
              {semesterId === upcoming && <Tag className="bg-primary-30 text-primary-90">다음 학기</Tag>}
              {isPast && <Tag className="bg-coolgray-10 text-coolgray-60">지난 학기</Tag>}
              {goal === 0 && !isPast && !isSeasonal(semesterId) && (
                <Tag className="bg-coolgray-10 text-coolgray-60">휴학</Tag>
              )}
            </h3>
            <span className="text-[15px] font-semibold">
              <b className="text-xl text-primary-90">{credits}</b> / {goal}학점
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-coolgray-10">
            <div
              className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
              style={{
                width: `${goal > 0 ? Math.min(100, (credits / goal) * 100) : 0}%`,
                background: PROGRESS_GRADIENT,
              }}
            />
          </div>
          {!isPast && (
            <div className="mt-1.5 flex items-center justify-between text-sm text-coolgray-60">
              <span>{goalText}</span>
              <div className="-mr-2 flex items-center">
                <GoalButton
                  label={`${label} 목표 학점 줄이기`}
                  disabled={goal <= credits && !removable}
                  onClick={() => editor.changeGoal(semesterId, goal - 1)}
                >
                  −
                </GoalButton>
                <GoalInput
                  label={`${label} 목표 학점`}
                  goal={goal}
                  max={maxCreditsOf(semesterId)}
                  onCommit={(value) => editor.changeGoal(semesterId, value)}
                />
                <GoalButton
                  label={`${label} 목표 학점 늘리기`}
                  disabled={goal >= maxCreditsOf(semesterId)}
                  onClick={() => editor.changeGoal(semesterId, goal + 1)}
                >
                  +
                </GoalButton>
              </div>
            </div>
          )}
        </div>

        {courses.length > 0 ? (
          <ul>
            {courses.map((course) => (
              <li key={course.id} className="border-coolgray-10 not-last:border-b">
                <CourseRow
                  course={course}
                  editor={editor}
                  draggable={isWide}
                  onOpen={() => onOpenCourse(course.id)}
                  onDragStart={(event) => onDragStart(event, course.id)}
                  onDragEnd={onDragEnd}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-5 text-body-s text-coolgray-60 redesign:text-coolgray-90">
            {isWide ? '여기로 끌어다 놓으세요.' : '아직 담은 과목이 없어요.'}
            {removable && (
              <button
                type="button"
                onClick={() => editor.removeSemester(semesterId)}
                className="ml-1 min-h-10 cursor-pointer px-1 font-medium underline underline-offset-3"
              >
                학기 삭제
              </button>
            )}
          </p>
        )}
      </section>
      {recommendations && number !== null && (
        <SemesterRecommendations
          recommendations={recommendations}
          number={number}
          courses={recommendedCourses(recommendations, plan, number)}
          onAdd={(course) => editor.addRecommended(course, semesterId)}
        />
      )}
    </div>
  );
}

interface ICourseRowProps {
  course: TRoadmapCourse;
  editor: TRoadmapEditor;
  draggable: boolean;
  onOpen: () => void;
  onDragStart: (event: DragEvent) => void;
  onDragEnd: () => void;
}

function CourseRow({ course, editor, draggable, onOpen, onDragStart, onDragEnd }: ICourseRowProps) {
  const { kind, courseType } = parseRequirementKey(course.requirementKey);
  const result = courseResultOf(editor.evaluated, course);
  const notices = [...(result?.warnings ?? [])];
  if (result?.codeStatus === 'COMPLETED') notices.push('이미 이수한 과목이라 학점에 더하지 않았어요.');
  if (result?.codeStatus === 'SEMESTER_COMPLETED') notices.push('성적표에 반영된 학기라 학점에 더하지 않았어요.');
  if (result?.codeStatus === 'OTHER_TYPE')
    notices.push(`${result.classifiedAs ?? '다른 영역'} 과목이에요. 그 영역에서 담아 주세요.`);
  if (result?.codeStatus === 'DUPLICATED') notices.push('같은 과목을 이미 담아 학점에 더하지 않았어요.');
  const meta = [
    `${courseTypeName(courseType)}${kind === 'REQUIRED' ? ' 필수' : ''}`,
    course.courseCode,
    course.english && '영어 강의',
  ].filter(Boolean);

  return (
    // 버튼은 Firefox에서 끌리지 않으므로 끌기는 바깥 상자가 맡는다.
    <div draggable={draggable} onDragStart={onDragStart} onDragEnd={onDragEnd} className="lg:cursor-grab">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-15 w-full cursor-pointer items-center gap-2.5 bg-white px-4 py-2.5 text-left break-keep hover:bg-primary-30"
      >
        <DragGrip />
        <span className="min-w-0 flex-1 wrap-anywhere">
          <span className="block text-[15px] leading-5.5 font-semibold">
            {course.name || requirementLabel(course.requirementKey)}
          </span>
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] leading-4.5 text-coolgray-60">
            {meta.join(', ')}
            {/* 행 전체가 과목 상세를 여는 버튼이라 칩은 모양만 낸다. */}
            {!course.name && (
              <span className="rounded-full border border-primary-60 px-2 py-px text-xs leading-4.5 font-medium text-primary-90">
                과목 정하기
              </span>
            )}
          </span>
          {course.alternative && (
            <span className="block text-[13px] leading-4.5 text-coolgray-60">못 잡으면 {course.alternative}</span>
          )}
          {notices.map((notice) => (
            <span key={notice} className="block text-[13px] leading-4.5 font-medium text-alert">
              {notice}
            </span>
          ))}
        </span>
        <span className="shrink-0 text-sm font-semibold tabular-nums">{course.credits}학점</span>
      </button>
    </div>
  );
}

function Tag({ className, children }: { className: string; children: string }) {
  return <span className={`rounded-sm px-1.5 text-xs leading-4.5 font-semibold ${className}`}>{children}</span>;
}

interface IGoalInputProps {
  label: string;
  goal: number;
  max: number;
  onCommit: (goal: number) => void;
}

// 숫자를 눌러 목표를 바로 적는다. 다 적고 나가거나 Enter를 누르면 반영하고, Escape를 누르면 되돌린다.
function GoalInput({ label, goal, max, onCommit }: IGoalInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const canceled = useRef(false);

  return (
    <input
      aria-label={`${label}, 0에서 ${max}까지`}
      inputMode="numeric"
      autoComplete="off"
      enterKeyHint="done"
      value={draft ?? goal}
      onFocus={() => {
        canceled.current = false;
        setDraft(String(goal));
      }}
      onChange={(event) => {
        const { value } = event.target;
        if (/^\d{0,2}$/.test(value) && Number(value) <= max) setDraft(value);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== 'Escape') return;
        canceled.current = event.key === 'Escape';
        event.currentTarget.blur();
      }}
      onBlur={() => {
        setDraft(null);
        if (draft && !canceled.current) onCommit(Number(draft));
      }}
      className="h-8 w-10 cursor-text bg-transparent text-center text-base font-semibold text-coolgray-90 caret-primary-90 outline-none"
    />
  );
}

interface IGoalButtonProps {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: string;
}

function GoalButton({ label, disabled, onClick, children }: IGoalButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="h-11 w-11 cursor-pointer rounded-md text-lg text-coolgray-90 hover:not-disabled:bg-coolgray-10 disabled:cursor-not-allowed disabled:text-coolgray-20 lg:h-9 lg:w-9"
    >
      {children}
    </button>
  );
}
