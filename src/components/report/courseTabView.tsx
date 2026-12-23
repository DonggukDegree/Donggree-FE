/**
 * [졸업 판정] 영역별 상세 탭뷰
 * 학업 리포트 화면 중단. 이 회원에게 적용되는 이수구분(공통교양·전공 등)을 탭으로 두고,
 * 활성 탭의 상세(영역 카드 · 미충족 사유 · 영역 이수 현황)만 조회해 그린다.
 * 탭마다 별도 캐시라 한 번 본 탭은 다시 눌러도 즉시 표시된다.
 * 제목 오른쪽 '성적 보기' 토글을 켜면 과목별 성적 칩과 영역 평균 학점(탭 평점)을 함께 보여 준다. (탭을 바꿔도 유지)
 */
import { useState } from 'react';

import type { TChipVariant } from '@/components/common/feedback/chip';
import Loading from '@/components/common/feedback/loading';
import Toggle from '@/components/common/inputs/toggle';
import AreaCourseList from '@/components/report/areaCourseList';
import AreaDetailCard from '@/components/report/areaDetailCard';
import { FEATURES } from '@/constants/features';
import useReportDetail from '@/hooks/report/useReportDetail';
import type { TReportPreviewDetails } from '@/types/admin/TPostReportPreview';
import { COURSE_LABEL, type TCourseType } from '@/types/course';
import type { TGetReportDetailResult, TReportItemStatus } from '@/types/report/TGetReportDetail';
import { trackEvent } from '@/utils/analytics/analytics';
import { formatGpa } from '@/utils/report/gradeTone';
import horizontalScrollHintRef, { HORIZONTAL_SCROLL_HINT_CLASS } from '@/utils/report/horizontalScrollHint';

// 과목 이수 상태 → 칩 variant 매핑
const STATUS_TO_CHIP: Record<TReportItemStatus, TChipVariant> = {
  SATISFIED: 'satisfied', // 필수 이수 → 충족
  UNSATISFIED: 'unsatisfied', // 필수 미이수 → 불충족
  OPTIONAL: 'selected', // 선택 이수 → 선택
};

interface ICourseTabViewProps {
  // summary의 areaOverviews에서 받은, 이 회원에게 적용되는 영역 탭 목록
  courseTypes: TCourseType[];
  previewDetails?: TReportPreviewDetails;
  // 바깥 목록에서도 탭을 바꿀 때만 준다. 없으면 안에서 기억한다.
  selectedTab?: TCourseType;
  onTabChange?: (courseType: TCourseType) => void;
}

export default function CourseTabView({ courseTypes, previewDetails, selectedTab, onTabChange }: ICourseTabViewProps) {
  const [innerTab, setInnerTab] = useState<TCourseType>(courseTypes[0] ?? 'COMMON_GENERAL');
  const activeTab = selectedTab ?? innerTab;
  const setActiveTab = onTabChange ?? setInnerTab;
  const [showGrades, setShowGrades] = useState(false);

  // 사용자가 영역 상세 탭을 눌러 리포트를 파고드는지 집계한다. (같은 탭 재클릭은 제외)
  const handleTabClick = (course: TCourseType) => {
    if (course !== activeTab && previewDetails === undefined) {
      trackEvent('report_area_tab_click', { course_type: course });
    }
    setActiveTab(course);
  };

  const handleGradeToggle = (checked: boolean) => {
    if (previewDetails === undefined) trackEvent('report_grade_toggle', { grades_on: checked });
    setShowGrades(checked);
  };

  return (
    <div className="flex flex-col gap-7 redesign:gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1 break-keep">
            <h3 className="text-heading-5 text-coolgray-90">영역별 이수 현황</h3>
            <p className="text-body-s text-coolgray-60 redesign:hidden">
              아래에서 원하는 영역 탭을 클릭해 자세한 정보를 확인하세요.
            </p>
          </div>
          {/* 성적 보기 토글: 제목 오른쪽. 글자를 눌러도 토글된다. */}
          <label className="shrink-0 flex items-center gap-2 cursor-pointer">
            <span className="text-body-s text-coolgray-90">성적 보기</span>
            <Toggle checked={showGrades} onChange={handleGradeToggle} />
          </label>
        </div>
        <div
          ref={horizontalScrollHintRef}
          className={`w-full border-b border-coolgray-20 redesign:border-0 overflow-x-auto ${HORIZONTAL_SCROLL_HINT_CLASS}`}
        >
          {/* 폭이 충분하면 가운데 정렬하고, 넘치면 첫 탭부터 잘림 없이 스크롤한다. */}
          <div className="flex w-max min-w-full justify-center redesign:justify-start gap-4 redesign:gap-1.5 lg:gap-8">
            {courseTypes.map((course) => (
              <button
                key={course}
                type="button"
                onClick={() => handleTabClick(course)}
                className={
                  FEATURES.REDESIGN
                    ? `shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-[15px] leading-5.5 font-medium whitespace-nowrap ${activeTab === course ? 'bg-primary-30 text-primary-90' : 'text-coolgray-60'}`
                    : `text-heading-6 lg:text-heading-5 lg:font-semibold py-2 shrink-0 whitespace-nowrap cursor-pointer ${activeTab === course ? 'text-primary-90 border-b-2 border-primary-90' : 'text-coolgray-90'}`
                }
              >
                {COURSE_LABEL[course]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 미리보기에는 내 성적표 조회 훅 자체를 마운트하지 않는다. */}
      {previewDetails === undefined ? (
        <SavedCourseTabPanel key={activeTab} courseType={activeTab} showGrades={showGrades} />
      ) : (
        <CourseTabPanel key={activeTab} data={previewDetails[activeTab]} showGrades={showGrades} />
      )}
    </div>
  );
}

function SavedCourseTabPanel({ courseType, showGrades }: { courseType: TCourseType; showGrades: boolean }) {
  const { data, isPending, isError } = useReportDetail(courseType);
  if (isPending) return <Loading variant="inline" />;
  return <CourseTabPanel data={isError ? undefined : data} showGrades={showGrades} />;
}

function CourseTabPanel({ data, showGrades }: { data?: TGetReportDetailResult; showGrades: boolean }) {
  if (!data) return <p className="py-10 text-center text-body-l text-coolgray-60">정보를 불러오지 못했어요.</p>;
  if (FEATURES.REDESIGN) return <AreaCourseList data={data} statusToChip={STATUS_TO_CHIP} showGrades={showGrades} />;
  return (
    <div className="flex flex-col gap-7 animate-fade-in">
      <div
        ref={horizontalScrollHintRef}
        className={`flex gap-3 overflow-x-auto max-lg:pb-2 ${HORIZONTAL_SCROLL_HINT_CLASS}`}
      >
        {data.areaDetails.map((area) => (
          <AreaDetailCard
            key={area.areaName}
            areaName={area.areaName}
            chipVariant={area.satisfied ? 'satisfied' : 'unsatisfied'}
            requiredCredits={area.targetCredits}
            completedCredits={area.earnedCredits}
            showGrades={showGrades}
            subjects={area.items.map((item) => ({
              name: item.title,
              credits: item.credit,
              chipVariant: STATUS_TO_CHIP[item.status],
              details: item.detail ?? undefined,
              grade: item.grade ?? undefined,
              detailGrades: item.detailGrades ?? undefined,
            }))}
          />
        ))}
      </div>

      {/* 두 요약 박스는 모바일에서 나란히 두기엔 좁아 세로로 쌓는다. */}
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-10 @5xl:gap-4">
        <div
          data-report-section="unsatisfied-reasons"
          className="surface-inner flex-1 border border-coolgray-20 p-4 flex flex-col gap-2"
        >
          <span className="text-body-l font-semibold text-coolgray-90">미충족 사유</span>
          {data.unsatisfiedReasons.length > 0 ? (
            <div className="flex flex-col gap-0.5">
              {data.unsatisfiedReasons.map((reason) => (
                <span key={reason} className="text-body-s font-medium text-alert break-keep">
                  {reason}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-body-s font-medium text-coolgray-60">해당사항 없음</span>
          )}
        </div>

        <div className="surface-inner flex-1 border border-coolgray-20 p-4 flex flex-col gap-2">
          <span className="text-body-l font-semibold text-coolgray-90">영역 이수 현황</span>
          <div className="flex justify-between gap-2 text-body-s font-medium text-coolgray-90">
            <span>이수 학점</span>
            <span>{data.creditStatus.earnedCredits}학점</span>
          </div>
          <div className="flex justify-between gap-2 text-body-s font-medium text-coolgray-90">
            <span>목표 이수 학점</span>
            <span>{data.creditStatus.targetCredits}학점</span>
          </div>
          <div className="flex justify-between gap-2 text-body-s font-medium text-coolgray-90">
            <span>잔여 학점</span>
            <span className="text-primary-60">{data.creditStatus.remainingCredits}학점</span>
          </div>
          {showGrades && (
            <div className="flex justify-between gap-2 text-body-s font-medium text-coolgray-90">
              <span>영역 평균 학점</span>
              <span>{formatGpa(data.gpa)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
