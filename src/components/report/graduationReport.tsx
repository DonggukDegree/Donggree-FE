/** [졸업 판정 > 리포트] 사용자 조회·홈 체험·관리자 미리보기에서 공유하는 동일한 리포트 화면 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import Chart from '@/assets/icons/chart.svg?react';
import Warning from '@/assets/icons/warning.svg?react';
import Button from '@/components/common/inputs/button';
import PageIcon from '@/components/common/pageIcon';
import AdditionalRequirementNotice from '@/components/report/additionalRequirementNotice';
import CourseSummaryCard from '@/components/report/courseSummaryCard';
import CourseTabView from '@/components/report/courseTabView';
import ProgressBar from '@/components/report/progressBar';
import { ReportAreaList, ReportHero } from '@/components/report/reportOverview';
import { FEATURES } from '@/constants/features';
import { UNSUPPORTED_MAJOR_MODAL } from '@/constants/report/reportModals';
import useInView from '@/hooks/useInView';
import { useModalStore } from '@/stores/modalStore';
import type { TReportPreviewDetails } from '@/types/admin/TPostReportPreview';
import type { TCourseType } from '@/types/course';
import type { TGetReportSummaryResult } from '@/types/report/TGetReportSummary';
import { trackEvent, trackOncePerVisit } from '@/utils/analytics/analytics';
import { formatPoints } from '@/utils/point/point';
import { acknowledgePointReward } from '@/utils/point/pointReward';
import horizontalScrollHintRef, { HORIZONTAL_SCROLL_HINT_CLASS } from '@/utils/report/horizontalScrollHint';
import { toPercent } from '@/utils/report/percent';

// 요약, 영역별 달성률, 상세 탭을 나누는 연한 테두리 상자.
const SECTION_CLASS = 'min-w-0 rounded-lg border border-coolgray-20 bg-white p-4 lg:p-5 surface';

interface IGraduationReportProps {
  data: TGetReportSummaryResult;
  reportDepartment?: string | null; // 학생이 직접 고른 졸업 요건 기준 학과. 성적표의 학과 그대로면 없다.
  // 미리보기는 실제 화면의 버튼을 유지하고, 동작은 필요한 시연 콜백으로 바꿀 수 있다.
  preview?: {
    details: TReportPreviewDetails;
    onRestart?: () => void;
    onEdit?: () => void;
    showAdditionalNotice?: boolean;
  };
}

export default function GraduationReport({ data, reportDepartment, preview }: IGraduationReportProps) {
  const navigate = useNavigate();
  const openAlert = useModalStore((state) => state.openAlert);
  const isPreview = preview !== undefined;
  const [selectedArea, setSelectedArea] = useState<TCourseType>();
  const detailRef = useRef<HTMLDivElement>(null);
  const [headerRef, headerInView] = useInView();
  const [summaryRef, summaryInView] = useInView();
  const [statsRef, statsInView] = useInView();
  const [areaRef, areaInView] = useInView();
  const [tabRef, tabInView] = useInView(0.1);
  const [buttonRef, buttonInView] = useInView();

  // 졸업 판정 리포트를 실제로 확인한 시점(요약 조회 성공). PASS/FAIL·달성률을 함께 집계한다.
  useEffect(() => {
    if (isPreview) return;
    trackOncePerVisit('graduation_check', {
      graduated: data.summary.graduated,
      achievement_rate: data.summary.achievementRate,
    });
  }, [data, isPreview]);

  // 졸업 리포트를 처음 확인해 받은 포인트를 한 번만 안내한다. 서버가 이미 안내한 적립은 다시 알려주지 않는다.
  useEffect(() => {
    if (isPreview) return;
    let active = true;
    void acknowledgePointReward({ reason: 'GRADUATION_REPORT_FIRST_VIEW' }).then((amount) => {
      if (active && amount !== null) toast.success(`리포트 최초 확인으로 ${formatPoints(amount)}가 적립되었습니다.`);
    });
    return () => {
      active = false;
    };
  }, [isPreview]);

  // 복수전공 판정 누락·복수전공 2·부전공·편입으로 정확도 경고가 필요하면 조회할 때마다 안내한다.
  const hasUnsupportedMajor = data?.hasUnsupportedMajor;
  useEffect(() => {
    if (!hasUnsupportedMajor) return;
    if (!isPreview) trackOncePerVisit('unsupported_major_notice');
    openAlert({
      icon: Warning,
      title: UNSUPPORTED_MAJOR_MODAL.title,
      subtitle: UNSUPPORTED_MAJOR_MODAL.subtitle,
      description: UNSUPPORTED_MAJOR_MODAL.description,
      buttonText: '닫기',
      buttonVariant: 'primary',
    });
  }, [hasUnsupportedMajor, openAlert, isPreview]);

  // 하단 버튼 영역의 노출만 기록한다. 생성 완료나 완독을 의미하지 않는다.
  useEffect(() => {
    if (!buttonInView || isPreview) return;
    trackOncePerVisit('graduation_report_complete');
  }, [buttonInView, isPreview]);

  const { summary, areaOverviews } = data;
  const graduationStatus: 'PASS' | 'FAIL' = summary.graduated ? 'PASS' : 'FAIL';
  // 이 회원에게 적용되는 영역 탭 목록 (탭뷰가 활성 탭만 조회)
  const courseTypes = areaOverviews.map((area) => area.courseType);
  // 영역 목록에서 고르면 아래 상세 탭을 그 영역으로 바꾸고 내려간다.
  const openArea = (courseType: TCourseType) => {
    if (!isPreview) trackEvent('report_area_tab_click', { course_type: courseType });
    setSelectedArea(courseType);
    detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {(!isPreview || preview?.showAdditionalNotice) && (
        <AdditionalRequirementNotice
          notices={data.additionalNotices ?? []}
          forceShow={isPreview}
          previewMode={isPreview}
        />
      )}
      {/*
        넓은 화면은 왼쪽에 요약, 오른쪽에 영역별 현황을 둔다.
        홈 시연처럼 PC에서도 좁은 자리에 들어가므로 브라우저 폭이 아니라 놓인 자리의 폭(@5xl)으로 나눈다.
      */}
      <div className="@container">
        <div className="flex flex-col gap-4 px-4 pt-6 pb-16 lg:gap-7 lg:px-8 lg:pt-14 lg:pb-24 @5xl:mx-auto @5xl:grid @5xl:w-full @5xl:max-w-336 @5xl:grid-cols-[320px_minmax(0,1fr)] @5xl:items-start @5xl:gap-x-5 @7xl:grid-cols-[344px_minmax(0,1fr)] @7xl:gap-x-7">
          {/* 헤더 */}
          <div
            ref={headerRef}
            className={`page-heading page-heading-below flex flex-col items-center mb-3 gap-4 lg:mb-5 lg:gap-6 @5xl:col-span-2 ${headerInView ? 'animate-fade-in-up' : 'opacity-0'}`}
          >
            <Chart className="w-10 h-10 lg:w-20 lg:h-20 shrink-0" />
            <h2 className="text-heading-4 lg:text-heading-2 text-coolgray-90">
              {/* 화면에 100%로 보일 때만 학사모를 쓴다. */}
              <PageIcon name={toPercent(summary.achievementRate) === 100 ? 'graduation' : 'report-reading'} />
              나의 학업 리포트
            </h2>
            {reportDepartment && (
              <p className="text-center redesign:text-left text-body-s break-keep text-coolgray-60 redesign:text-coolgray-90 lg:text-body-m">
                <b className="font-semibold text-primary-90">{reportDepartment}</b> 졸업 요건으로 보고 있어요.
              </p>
            )}
          </div>

          {FEATURES.REDESIGN ? (
            <>
              <section
                ref={summaryRef}
                data-report-section="summary"
                className={`${SECTION_CLASS} flex flex-col gap-4 @5xl:sticky @5xl:top-20 @5xl:row-span-2 ${summaryInView ? 'animate-fade-in-up' : 'opacity-0'}`}
              >
                <ReportHero data={data} isVisible={summaryInView} />
              </section>
              <section
                ref={areaRef}
                data-report-section="areas"
                className={`${SECTION_CLASS} @container ${areaInView ? 'animate-fade-in-up' : 'opacity-0'}`}
              >
                <ReportAreaList areas={areaOverviews} isVisible={areaInView} onSelect={openArea} />
              </section>
            </>
          ) : (
            <>
              {/* 달성률 */}
              <div
                ref={summaryRef}
                data-report-section="summary"
                className={`flex flex-col items-center redesign:items-start gap-3.5 lg:gap-5 @5xl:col-span-2 @5xl:items-start ${summaryInView ? 'animate-fade-in-up' : 'opacity-0'}`}
              >
                <p className="text-center redesign:text-left text-[22px] leading-7.5 font-medium text-coolgray-90 tabular-nums lg:text-[26px] lg:leading-9">
                  졸업까지 <b className="font-semibold text-primary-90">{summary.achievementRate}%</b> 달성했어요!
                </p>
                <ProgressBar progress={summary.achievementRate} animate={summaryInView} />
              </div>

              {/* 요약. 넓은 화면에서는 영역별 현황을 내려 보는 동안에도 보이도록 왼쪽에 고정한다. */}
              <div
                ref={statsRef}
                className={`${SECTION_CLASS} flex flex-col gap-5 @5xl:sticky @5xl:top-20 @5xl:row-span-2 @5xl:max-h-[calc(100vh-96px)] @5xl:overflow-y-auto ${statsInView ? 'animate-fade-in-up' : 'opacity-0'}`}
              >
                <h3 className="text-heading-5 text-coolgray-90">요약</h3>
                <div className="flex flex-col gap-3">
                  <div className="flex justify-between gap-2">
                    <span className="text-heading-6 text-coolgray-90">이수 학점</span>
                    <span className="text-heading-6 text-coolgray-90">{summary.earnedCredits}학점</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-heading-6 text-coolgray-90">목표 이수 학점</span>
                    <span className="text-heading-6 text-coolgray-90">{summary.targetCredits}학점</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-heading-6 text-coolgray-90">잔여 학점</span>
                    <span className="text-heading-6 text-primary-60">{summary.remainingCredits}학점</span>
                  </div>
                </div>
                <div className="flex flex-col gap-3 border-t border-coolgray-20 pt-5">
                  <div className="w-full flex justify-between gap-2">
                    <span className="text-heading-6 text-coolgray-90">총 평점 평균</span>
                    <span className="text-heading-6 text-coolgray-90">{summary.gpa}</span>
                  </div>
                  <div className="w-full flex justify-between gap-2">
                    <span className="text-heading-5 text-primary-60">졸업 판정</span>
                    <span
                      className={`text-heading-5 font-bold ${graduationStatus === 'PASS' ? 'text-primary-60' : 'text-coolgray-30'}`}
                    >
                      {graduationStatus}
                    </span>
                  </div>
                </div>

                {/* 전체 졸업요건 미충족 사유 (없으면 숨김). 졸업 판정 아래에 영역별 사유와 같은 색으로 보인다 */}
                {summary.unsatisfiedReasons.length > 0 && (
                  <div className="flex flex-col gap-1 break-keep">
                    {summary.unsatisfiedReasons.map((reason) => (
                      <span key={reason} className="text-button-s leading-5 text-alert">
                        {reason}
                      </span>
                    ))}
                  </div>
                )}

                {/*
          영어패스제 유의사항 문구
        */}
                {data.englishPassed === false && (
                  <div className="flex flex-col gap-1 break-keep">
                    <span className="text-button-s leading-5 text-primary-60">
                      *유의: 외국어패스가 미충족이므로, 100%를 달성해도 졸업이 아닌 수료 상태입니다. (FAQ 확인)
                    </span>
                  </div>
                )}
              </div>

              {/* 영역별 달성률. 제목은 바로 아래 탭뷰와 함께 보인다. */}
              <div
                ref={areaRef}
                data-report-section="areas"
                className={`${SECTION_CLASS} ${areaInView ? 'animate-fade-in-up' : 'opacity-0'}`}
              >
                {/* 카드가 화면보다 많으면 가로로 스크롤한다. (모바일에서 특히 필요) */}
                <div
                  ref={horizontalScrollHintRef}
                  data-report-section="overview-cards"
                  className={`flex gap-3 overflow-x-auto max-lg:pb-2 ${HORIZONTAL_SCROLL_HINT_CLASS}`}
                >
                  {areaOverviews.map((area) => (
                    <CourseSummaryCard
                      key={area.courseType}
                      courseType={area.courseType}
                      progress={area.achievementRate}
                      remainingCredits={area.remainingCredits}
                      status={area.satisfied ? 'PASS' : 'FAIL'}
                      isVisible={areaInView}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 탭뷰 */}
          <div
            ref={tabRef}
            data-report-section="details"
            className={`${SECTION_CLASS} ${FEATURES.REDESIGN ? '@container' : ''} @5xl:col-start-2 ${tabInView ? 'animate-fade-in-up' : 'opacity-0'}`}
          >
            <div ref={detailRef} className="scroll-mt-24" />
            <CourseTabView
              courseTypes={courseTypes}
              previewDetails={preview?.details}
              selectedTab={selectedArea}
              onTabChange={setSelectedArea}
            />
          </div>

          {/* 버튼 */}
          <div
            ref={buttonRef}
            data-report-section="actions"
            className={`flex flex-col lg:flex-row items-center gap-4 justify-center max-lg:mt-4 @5xl:col-start-2 ${buttonInView ? 'animate-fade-in-up' : 'opacity-0'}`}
          >
            {preview?.onRestart ? (
              <Button className="w-60 max-w-full" onClick={preview.onRestart}>
                다시 하기
              </Button>
            ) : (
              <Button
                className="w-60 max-w-full"
                onClick={preview?.onEdit ?? (() => navigate('/my-page/academic-records'))}
              >
                내 학업 정보 수정
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
