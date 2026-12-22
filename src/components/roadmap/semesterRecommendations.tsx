/**
 * [수강 로드맵] 동글인들의 선택
 * 같은 학과 학생들이 같은 순서의 학기에 많이 들은 과목. 학기 카드 아래에 연한 주황 상자로 둔다.
 */
import { useState } from 'react';

import BasketIcon from '@/assets/icons/basket.svg?react';
import SparklesIcon from '@/assets/icons/sparkles.svg?react';
import HintTooltip from '@/components/common/feedback/hintTooltip';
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
  const [isExpanded, setIsExpanded] = useState(false);
  const people = `${recommendations.departmentName ?? '같은 학과'} 동글인들`;
  const first = courses?.[0];

  return (
    <section
      aria-label={`${number}학기 동글인들의 선택`}
      className="relative rounded-lg redesign:rounded-3xl border border-primary-60/35 bg-linear-to-br from-[#ffeed9] via-primary-30 to-[#fff1e6] redesign:in-data-[theme=dark]:from-primary-30 redesign:in-data-[theme=dark]:to-primary-30 p-4"
    >
      <h4 className="flex items-center gap-1.5 pr-7 text-lg leading-6.5 font-semibold text-primary-90">
        <SparklesIcon aria-hidden className="h-5.5 w-5.5 shrink-0" />
        동글인들의 선택!
      </h4>
      <HintTooltip
        label="동글인들의 선택 설명"
        text="동글인들의 수강 데이터를 서버가 무기명으로 분석해 추천하는 과목 리스트를 보여줘요."
        className="absolute top-[11px] right-2 h-9 w-9 text-primary-60"
      />
      <p className="mt-1.5 text-[13px] leading-5 wrap-anywhere text-coolgray-90">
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
                  <span className="mt-0.5 block text-xs leading-4 text-coolgray-90 tabular-nums">
                    {courseTypeName(courseType)}
                    {kind === 'REQUIRED' && ' 필수'} {course.credits}학점
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`${course.name}, 나도 담기`}
                  onClick={() => onAdd(course)}
                  className="relative flex h-8 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-sm redesign:rounded-[12px] bg-primary-60 px-2 text-xs font-semibold text-white after:absolute after:-inset-1.5 hover:opacity-90"
                >
                  <BasketIcon aria-hidden className="h-3.5 w-3.5 shrink-0" />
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
