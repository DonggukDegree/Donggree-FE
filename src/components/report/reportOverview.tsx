/**
 * [졸업 판정 > 리포트] 새 디자인의 요약 카드와 영역별 달성률 목록
 * 남은 학점을 가장 크게 보여 주고, 영역은 옆으로 넘기지 않고 한눈에 비교하도록 막대 목록으로 둔다.
 */
import { COURSE_LABEL, type TCourseType } from '@/types/course';
import type { TGetReportSummaryResult } from '@/types/report/TGetReportSummary';

const toPercent = (value: number) => Math.round(Math.min(100, Math.max(0, value)));

const Track = ({ percent, isDone, className }: { percent: number; isDone: boolean; className: string }) => (
  <div className={`overflow-hidden rounded-full bg-coolgray-10 ${className}`}>
    <div
      className={`h-full rounded-full transition-[width] duration-1000 ease-out motion-reduce:transition-none ${isDone ? '[background:var(--progress-done)]' : 'bg-primary-60'}`}
      style={{ width: `${percent}%` }}
    />
  </div>
);

const Notice = ({ tone, children }: { tone: string; children: string }) => (
  <li className="flex gap-2.5">
    <span aria-hidden="true" className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${tone}`} />
    {children}
  </li>
);

interface IReportHeroProps {
  data: TGetReportSummaryResult;
  isVisible: boolean;
}

export function ReportHero({ data, isVisible }: IReportHeroProps) {
  const { summary, englishPassed } = data;
  const percent = toPercent(summary.achievementRate);
  const stats = [
    { label: '이수 학점', value: summary.earnedCredits },
    { label: '목표 학점', value: summary.targetCredits },
    { label: '평균 평점', value: summary.gpa },
  ];
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-body-s text-coolgray-60">졸업까지</h3>
          <p className="text-[26px] leading-9 font-semibold tracking-tight text-coolgray-90 tabular-nums">
            {summary.remainingCredits > 0 ? `${summary.remainingCredits}학점 남았어요` : '학점을 다 채웠어요'}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-lg px-2.5 py-1 text-[13px] leading-5 font-medium ${
            summary.graduated ? 'bg-chip-green-bg text-chip-green' : 'bg-primary-30 text-primary-90'
          }`}
        >
          {summary.graduated ? '졸업 요건 충족' : '졸업 요건 미충족'}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Track percent={isVisible ? percent : 0} isDone={summary.graduated} className="h-2.5 flex-1" />
        <span className="text-[15px] font-semibold text-primary-90 tabular-nums">{percent}%</span>
      </div>
      <dl className="grid grid-cols-3 divide-x divide-coolgray-20 rounded-2xl bg-coolgray-10 py-3.5 text-center">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse gap-0.5">
            <dt className="text-[13px] leading-5 text-coolgray-60">{stat.label}</dt>
            <dd className="text-[18px] leading-6 font-semibold text-coolgray-90 tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>
      {(summary.unsatisfiedReasons.length > 0 || englishPassed === false) && (
        <ul className="flex flex-col gap-2 text-body-s break-keep text-coolgray-90">
          {summary.unsatisfiedReasons.map((reason) => (
            <Notice key={reason} tone="bg-alert">
              {reason}
            </Notice>
          ))}
          {englishPassed === false && (
            <Notice tone="bg-primary-60">
              외국어패스가 미충족이라 100%를 달성해도 졸업이 아닌 수료 상태예요. 자주 묻는 질문에서 확인해 주세요.
            </Notice>
          )}
        </ul>
      )}
    </>
  );
}

interface IReportAreaListProps {
  areas: TGetReportSummaryResult['areaOverviews'];
  isVisible: boolean;
  onSelect: (courseType: TCourseType) => void;
}

export function ReportAreaList({ areas, isVisible, onSelect }: IReportAreaListProps) {
  return (
    <>
      <h3 className="mb-1.5 text-heading-5 text-coolgray-90">영역별 달성률</h3>
      <ul data-report-section="overview-cards" className="@2xl:grid @2xl:grid-cols-2 @2xl:gap-x-8">
        {areas.map((area) => {
          const percent = toPercent(area.achievementRate);
          return (
            <li key={area.courseType}>
              <button
                type="button"
                onClick={() => onSelect(area.courseType)}
                className="flex w-full cursor-pointer flex-col gap-2 py-3 text-left"
              >
                <span className="flex w-full items-baseline justify-between gap-3">
                  <span className="text-[15px] font-medium text-coolgray-90">{COURSE_LABEL[area.courseType]}</span>
                  <span
                    className={`text-[13px] ${area.satisfied ? 'text-chip-green redesign:text-chip-blue' : 'text-coolgray-60'}`}
                  >
                    {area.satisfied
                      ? '충족'
                      : area.remainingCredits > 0
                        ? `${area.remainingCredits}학점 남음`
                        : '요건 확인 필요'}
                    <span className="ml-2 inline-block min-w-9 text-right text-[15px] font-semibold text-coolgray-90 tabular-nums">
                      {percent}%
                    </span>
                  </span>
                </span>
                <Track percent={isVisible ? percent : 0} isDone={area.satisfied} className="h-2 w-full" />
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
