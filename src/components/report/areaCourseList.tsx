/**
 * [졸업 판정 > 리포트] 새 디자인의 영역 상세
 * 영역마다 카드 하나를 두고 과목을 세로로 나열한다. 과목명이 잘리거나 옆으로 넘겨야 하는 일이 없게 한다.
 */
import Chip, { type TChipVariant } from '@/components/common/feedback/chip';
import GradeChip from '@/components/report/gradeChip';
import type { TGetReportDetailResult, TReportItemStatus } from '@/types/report/TGetReportDetail';
import { formatGpa } from '@/utils/report/gradeTone';

interface IAreaCourseListProps {
  data: TGetReportDetailResult;
  statusToChip: Record<TReportItemStatus, TChipVariant>;
  showGrades: boolean;
}

export default function AreaCourseList({ data, statusToChip, showGrades }: IAreaCourseListProps) {
  const { creditStatus } = data;
  return (
    <div className="flex animate-fade-in flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-body-s text-coolgray-60">
        <p>
          <span className="text-[20px] font-semibold text-coolgray-90 tabular-nums">{creditStatus.earnedCredits}</span>
          <span className="tabular-nums"> / {creditStatus.targetCredits}학점 이수</span>
        </p>
        <p className="tabular-nums">
          {creditStatus.remainingCredits > 0 && `${creditStatus.remainingCredits}학점 남음`}
          {showGrades && <span className="ml-3">영역 평균 {formatGpa(data.gpa)}</span>}
        </p>
      </div>

      {data.unsatisfiedReasons.length > 0 && (
        <ul
          data-report-section="unsatisfied-reasons"
          className="flex flex-col gap-1 rounded-xl bg-chip-red-bg px-4 py-3 text-body-s break-keep text-alert"
        >
          {data.unsatisfiedReasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}

      <div className="grid gap-3 @2xl:grid-cols-2">
        {data.areaDetails.map((area) => (
          <section key={area.areaName} className="surface-inner border px-4 pt-3.5 pb-1.5">
            <div className="flex items-center justify-between gap-3 pb-2">
              <div className="min-w-0">
                <h4 className="text-[16px] leading-6 font-semibold break-keep text-coolgray-90">{area.areaName}</h4>
                <p className="text-[13px] leading-5 text-coolgray-60 tabular-nums">
                  {area.targetCredits > 0
                    ? `${area.targetCredits}학점 중 ${area.earnedCredits}학점 이수`
                    : `${area.earnedCredits}학점 이수`}
                </p>
              </div>
              <Chip variant={area.satisfied ? 'satisfied' : 'unsatisfied'} compactOnMobile />
            </div>
            <ul className="divide-y divide-coolgray-10">
              {area.items.map((item) => (
                <li key={item.title} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[15px] leading-5.5 break-keep text-coolgray-90">{item.title}</p>
                    {item.detail?.map((name, index) => {
                      const grade = showGrades ? item.detailGrades?.[index] : null;
                      return (
                        <p key={name} className="flex items-center gap-1.5 text-[13px] leading-5 text-coolgray-60">
                          {name}
                          {grade && <GradeChip grade={grade} />}
                        </p>
                      );
                    })}
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[13px] text-coolgray-60 tabular-nums">
                    {showGrades && item.grade && <GradeChip grade={item.grade} />}
                    {item.credit}학점
                    <Chip variant={statusToChip[item.status]} compactOnMobile />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
