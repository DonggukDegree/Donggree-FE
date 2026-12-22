/**
 * [수강 로드맵] 동글인들의 선택
 * 같은 학과 학생들이 같은 순서의 학기에 많이 들은 과목. 학기 카드 아래에 연한 주황 상자로 둔다.
 */
import { useId, useState } from 'react';

import BasketIcon from '@/assets/icons/basket.svg?react';
import HelpIcon from '@/assets/icons/help.svg?react';
import SparklesIcon from '@/assets/icons/sparkles.svg?react';
import type { TRecommendedCourse, TRoadmapRecommendations } from '@/types/roadmap/TRoadmap';
import { courseTypeName, parseRequirementKey } from '@/utils/roadmap/requirement';

interface ISemesterRecommendationsProps {
  recommendations: TRoadmapRecommendations;
  number: number;
  courses: TRecommendedCourse[] | null; // 데이터가 모자란 학기는 null
  onAdd: (course: TRecommendedCourse) => void;
}

const VISIBLE_COUNT = 3;

export default function SemesterRecommendations({
  recommendations,
  number,
  courses,
  onAdd,
}: ISemesterRecommendationsProps) {
  const tooltipId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const people = `${recommendations.departmentName ?? '같은 학과'} 동글인들`;
  const first = courses?.[0];

  return (
    <section
      aria-label={`${number}학기 동글인들의 선택`}
      className="relative rounded-lg border border-primary-60/35 bg-linear-to-br from-[#ffeed9] via-primary-30 to-[#fff1e6] p-4"
    >
      <div className="flex items-center gap-1">
        <h4 className="flex items-center gap-1.5 text-lg leading-6.5 font-bold text-primary-90">
          <SparklesIcon aria-hidden className="h-5.5 w-5.5 shrink-0" />
          동글인들의 선택!
        </h4>
        {/* 설명은 상자 폭에 맞춰 제목 아래에 뜬다. 학기 목록이 가로로 스크롤되므로 상자 밖으로 내보내지 않는다. */}
        <span className="group -my-2 flex">
          <button
            type="button"
            aria-label="동글인들의 선택 설명"
            aria-describedby={tooltipId}
            className="flex h-10 w-8 cursor-pointer items-center justify-center text-coolgray-60"
          >
            <HelpIcon aria-hidden className="h-5 w-5" />
          </button>
          <span
            id={tooltipId}
            role="tooltip"
            className="pointer-events-none invisible absolute inset-x-3 top-12 z-10 rounded-md bg-coolgray-90 px-3 py-2.5 text-sm leading-5 text-white opacity-0 shadow-md transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
          >
            동글인들의 수강 이력을 서버가 무기명으로 분석해 추천하는 과목이에요.
          </span>
        </span>
      </div>
      <p className="mt-1.5 text-[15px] leading-5.5 wrap-anywhere text-coolgray-90">
        {first ? (
          <>
            {people}은 {number}학기에 <b className="font-bold">{first.name}</b> 과목을 많이 들었어요.
          </>
        ) : courses ? (
          `${people}이 ${number}학기에 많이 들은 과목을 모두 듣거나 담았어요.`
        ) : (
          `${people}이 ${number}학기에 많이 들은 과목은 아직 데이터가 적어 알 수 없어요.`
        )}
      </p>
      {courses && courses.length > 0 && (
        <ul className="mt-1.5">
          {(isExpanded ? courses : courses.slice(0, VISIBLE_COUNT)).map((course) => {
            const { kind, courseType } = parseRequirementKey(course.requirementKey);
            return (
              <li
                key={course.courseCode}
                className="flex items-center gap-2.5 border-primary-60/20 py-2.5 not-last:border-b"
              >
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="block text-base leading-5.5 font-semibold">{course.name}</span>
                  <span className="mt-0.5 block text-sm leading-5 text-coolgray-60 tabular-nums">
                    {courseTypeName(courseType)}
                    {kind === 'REQUIRED' && ' 필수'}, {course.credits}학점
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`${course.name}, 나도 담기`}
                  onClick={() => onAdd(course)}
                  className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-sm bg-primary-60 px-2.5 text-sm font-semibold text-white hover:opacity-90 lg:min-h-10"
                >
                  <BasketIcon aria-hidden className="h-4.5 w-4.5 shrink-0" />
                  나도 담기
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {courses && courses.length > VISIBLE_COUNT && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((current) => !current)}
          className="-mb-2 min-h-11 w-full cursor-pointer text-sm font-semibold text-primary-90 underline underline-offset-3"
        >
          {isExpanded ? '접기' : `${courses.length - VISIBLE_COUNT}과목 더 보기`}
        </button>
      )}
    </section>
  );
}
