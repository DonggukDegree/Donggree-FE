/** [수강 로드맵] 동글인들의 선택. 같은 학과 학생들이 같은 순서의 학기에 많이 들은 과목 */
import { useState } from 'react';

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
      className="border-t border-coolgray-10 bg-primary-30/50 px-4 py-3.5"
    >
      <h4 className="text-sm leading-5 font-bold text-primary-90">동글인들의 선택!</h4>
      {first ? (
        <p className="mt-0.5 text-[13px] leading-4.5 wrap-anywhere text-coolgray-60">
          {people}은 {number}학기에 <b className="font-semibold text-coolgray-90">{first.name}</b> 과목을 많이 들었어요.
        </p>
      ) : (
        <p className="mt-0.5 text-[13px] leading-4.5 text-coolgray-60">
          {courses
            ? `${people}이 ${number}학기에 많이 들은 과목을 모두 듣거나 담았어요.`
            : `${people}이 ${number}학기에 많이 들은 과목은 아직 데이터가 적어 알 수 없어요.`}
        </p>
      )}
      {courses && courses.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {(isExpanded ? courses : courses.slice(0, VISIBLE_COUNT)).map((course) => {
            const { kind, courseType } = parseRequirementKey(course.requirementKey);
            return (
              <li key={course.courseCode} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="block text-sm leading-5 font-semibold">{course.name}</span>
                  <span className="block text-xs leading-4.5 text-coolgray-60 tabular-nums">
                    {courseTypeName(courseType)}
                    {kind === 'REQUIRED' && ' 필수'}, {course.credits}학점
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`${course.name}, 나도 담기`}
                  onClick={() => onAdd(course)}
                  className="flex min-h-11 shrink-0 cursor-pointer items-center"
                >
                  <span className="rounded-full border border-primary-60 bg-white px-3 py-1 text-[13px] leading-4.5 font-semibold text-primary-90 hover:bg-primary-30">
                    나도 담기
                  </span>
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
          className="-mb-2 min-h-10 w-full cursor-pointer text-[13px] font-medium text-coolgray-60 underline underline-offset-3"
        >
          {isExpanded ? '접기' : `${courses.length - VISIBLE_COUNT}과목 더 보기`}
        </button>
      )}
    </section>
  );
}
