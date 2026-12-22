/**
 * [졸업 판정] 영역 상세 카드
 * 탭뷰(CourseTabView) 안에서 이수 영역 하나를 담당한다.
 * 영역의 충족 여부·목표/이수 학점과, 그 영역에 속한 과목 목록을 칩과 함께 보여 준다.
 * 성적 보기를 켜면 과목 학점 옆(소분류 묶음은 과목명 옆)에 성적 칩을 붙인다.
 */
import Chip, { type TChipVariant } from '@/components/common/feedback/chip';
import GradeChip from '@/components/report/gradeChip';

interface ISubject {
  name: string;
  credits: number;
  chipVariant: TChipVariant;
  details?: string[];
  grade?: string;
  // details와 같은 순서의 과목별 성적
  detailGrades?: (string | null)[];
}

interface IAreaDetailCardProps {
  areaName: string;
  chipVariant: TChipVariant;
  requiredCredits: number;
  completedCredits: number;
  subjects: ISubject[];
  showGrades?: boolean;
}

export default function AreaDetailCard({
  areaName,
  chipVariant,
  requiredCredits,
  completedCredits,
  subjects,
  showGrades = false,
}: IAreaDetailCardProps) {
  return (
    <div className="group/area w-40 lg:w-50 flex flex-col shrink-0 @5xl:grow">
      <div className="surface-inner border border-coolgray-20 p-2.5 lg:p-3 flex flex-col gap-2">
        <div className="flex flex-col">
          <span className="text-body-xs lg:text-body-s text-coolgray-60">이수 기준</span>
          <div className="flex items-center justify-between gap-1.5 lg:gap-2">
            <span className="text-heading-6 lg:text-heading-5 lg:font-semibold text-coolgray-90 max-w-[5em] break-words @5xl:max-w-none">
              {areaName}
            </span>
            <Chip variant={chipVariant} compactOnMobile />
          </div>
        </div>
        <span className="text-body-xs lg:text-body-s text-coolgray-60">
          {requiredCredits > 0
            ? `${requiredCredits}학점 중 ${completedCredits}학점 이수`
            : `${completedCredits}학점 이수`}
        </span>
      </div>

      <div className="w-full p-3 lg:p-4 flex flex-col gap-1">
        <span className="text-body-xs lg:text-body-s text-coolgray-60">소영역 분석</span>
        {/* 영역이 하나뿐인 탭은 넓은 화면에서 과목을 세 줄로 나눠 빈자리를 채운다. */}
        <div className="w-full flex flex-col @5xl:group-only/area:grid @5xl:group-only/area:grid-cols-3 @5xl:group-only/area:gap-x-6">
          {subjects.map((subject) => (
            <div key={subject.name} className="w-full border-b border-coolgray-10 py-2 lg:py-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-1.5 lg:gap-2">
                <div className="min-w-0 flex flex-col gap-1">
                  <span className="text-button-s max-lg:leading-5 lg:text-heading-6 lg:font-medium text-coolgray-90 max-w-[6em] break-words @5xl:max-w-none">
                    {subject.name}
                  </span>
                  <span className="flex items-center gap-1 text-body-xs text-coolgray-60">
                    {subject.credits}학점
                    {showGrades && subject.grade && <GradeChip grade={subject.grade} />}
                  </span>
                </div>
                <Chip variant={subject.chipVariant} compactOnMobile />
              </div>
              {subject.details && subject.details.length > 0 && (
                <div className="flex flex-col gap-0.5">
                  {subject.details.map((detail, index) => {
                    const detailGrade = showGrades ? subject.detailGrades?.[index] : null;
                    return (
                      <span key={detail} className="flex items-center gap-1">
                        <span className="text-body-xs text-primary-90 max-w-[8em] break-words @5xl:max-w-none">
                          {detail}
                        </span>
                        {detailGrade && <GradeChip grade={detailGrade} />}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
