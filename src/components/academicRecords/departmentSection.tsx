/**
 * [내 학업 정보 관리] 졸업 요건 기준 학과 섹션
 * 전과를 생각하는 학생이 다른 학과의 졸업 요건으로 리포트를 볼 수 있게 한다.
 * 바꾸면 기존 전공이 모두 이수 구분 일교, 이수 영역 자선이 되므로, 저장하기 전에 무엇이 달라지는지와 직접 할 일을 알린다.
 */
import DepartmentSelect from '@/components/common/inputs/departmentSelect';
import { FEATURES } from '@/constants/features';
import useChangeReportDepartment from '@/hooks/report/useChangeReportDepartment';
import useReportDepartments from '@/hooks/report/useReportDepartments';
import { useModalStore } from '@/stores/modalStore';
import type { TDepartmentOption, TStudentTrack } from '@/types/department';
import type { TReportMeta } from '@/types/report/TGetUserReports';
import { departmentLabel } from '@/utils/department';

interface IDepartmentSectionProps {
  meta: TReportMeta;
  editMode: boolean; // 편집 중인 예전 이수 구분이 새 학과에 저장되지 않도록 잠근다.
  className?: string;
}

const NOTICE_CLASS = 'flex list-disc flex-col gap-2 pl-5 text-body-s break-keep lg:text-body-m';
const ROADMAP_NOTICE = <li>수강 로드맵에 담은 과목이 모두 빠져요.</li>;

export default function DepartmentSection({ meta, editMode, className = '' }: IDepartmentSectionProps) {
  const { data: departments } = useReportDepartments();
  const { mutate: changeDepartment, isPending } = useChangeReportDepartment();
  const openConfirm = useModalStore((state) => state.openConfirm);
  const isChanged = meta.reportDepartmentId !== null;

  const confirmRestore = () =>
    openConfirm({
      title: '원래 학과로 되돌릴까요?',
      action: `성적표의 학과: ${meta.department ?? '미기재'}`,
      details: (
        <ul className={NOTICE_CLASS}>
          <li>이수 구분과 이수 영역이 학과를 바꾸기 전으로 돌아가요. 그 뒤에 직접 바꾼 이수 구분도 함께 되돌아가요.</li>
          {ROADMAP_NOTICE}
        </ul>
      ),
      confirmText: '되돌리기',
      confirmVariant: 'alert',
      onConfirm: () => changeDepartment(null),
    });

  const confirmChange = (department: TDepartmentOption, track: TStudentTrack | null) => {
    const action = `새 기준: ${departmentLabel(department.departmentName, track)}`;
    const onConfirm = () => changeDepartment({ departmentId: department.id, track });
    // 학과가 그대로면 전공 과목도 그대로라 졸업 요건만 달라진다.
    if (department.id === meta.reportDepartmentId) {
      openConfirm({
        title: '과정을 바꿀까요?',
        action,
        details: (
          <ul className={NOTICE_CLASS}>
            <li>고른 과정의 졸업 요건으로 리포트를 다시 계산해요. 이수 구분은 그대로예요.</li>
            {ROADMAP_NOTICE}
          </ul>
        ),
        confirmText: '바꾸기',
        confirmVariant: 'alert',
        onConfirm,
      });
      return;
    }
    openConfirm({
      title: '학과를 바꿀까요?',
      action,
      details: (
        <ul className={NOTICE_CLASS}>
          <li>
            지금 전공 과목이 <b className="font-semibold">모두 일반교양(이수 영역은 자선)</b>으로 바뀌어요.
          </li>
          <li>
            새 학과에서도 전공으로 인정되는 과목은 {FEATURES.REDESIGN ? '수강 이력에서 과목을 눌러' : '편집 모드에서'}{' '}
            이수 구분을 <b className="font-semibold">직접 전공으로</b> 바꿔 주세요. 저장하면 이수 영역은 원래대로
            돌아와요.
          </li>
          {ROADMAP_NOTICE}
          <li>성적표의 원래 학과로 언제든 되돌릴 수 있고, PDF를 새로 올려도 원래 학과로 돌아가요.</li>
        </ul>
      ),
      confirmText: '바꾸기',
      confirmVariant: 'alert',
      onConfirm,
    });
  };

  // 고를 학과가 없으면(해당 학번의 요건 없음) 보여 줄 것이 없다. 이미 바꿨다면 되돌릴 수 있게 남긴다.
  if (!isChanged && !departments?.length) return null;

  return (
    <section aria-label="졸업 요건 기준 학과" className={className}>
      <p className="text-heading-5 text-coolgray-90 lg:text-heading-3 redesign:lg:text-heading-5">
        졸업 요건 기준 학과
      </p>
      <p className="text-center text-body-s break-keep text-coolgray-60 lg:text-body-m">
        전과를 생각하고 있다면 다른 학과를 골라 졸업 요건을 확인해 보세요.
      </p>
      <div className="w-full max-w-160">
        <DepartmentSelect
          key={meta.reportDepartmentId}
          departments={departments ?? []}
          collegeName={isChanged ? meta.reportCollegeName : meta.collegeName}
          departmentName={isChanged ? meta.reportDepartment : meta.department}
          track={meta.reportTrack}
          disabled={!departments || editMode || isPending}
          onSelect={(department, track) =>
            department.departmentName === meta.department && department.collegeName === meta.collegeName
              ? confirmRestore()
              : confirmChange(department, track)
          }
        />
      </div>
      {editMode && (
        <p className="text-center text-body-s break-keep text-coolgray-60">편집을 마치면 학과를 바꿀 수 있어요.</p>
      )}
      {isChanged && !editMode && (
        <button
          type="button"
          disabled={isPending}
          onClick={confirmRestore}
          className="min-h-10 cursor-pointer text-body-s font-semibold break-keep text-coolgray-60 underline underline-offset-3 disabled:cursor-not-allowed"
        >
          {meta.department ? `원래 학과(${meta.department})로 되돌리기` : '원래 학과로 되돌리기'}
        </button>
      )}
    </section>
  );
}
