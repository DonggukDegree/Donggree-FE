/**
 * [수강 로드맵 > 신입생] 단과대학과 학과 선택
 * 성적표가 없는 신입생은 학과를 직접 골라야 졸업 요건을 불러올 수 있다.
 * 처음 고를 때는 바로 시작하고, 이미 고른 학과를 바꿀 때는 담은 과목이 모두 빠진다고 먼저 알린다.
 */
import { useNavigate } from 'react-router-dom';

import RoadmapIcon from '@/assets/icons/roadmap.svg?react';
import Loading from '@/components/common/feedback/loading';
import Button from '@/components/common/inputs/button';
import DepartmentSelect from '@/components/common/inputs/departmentSelect';
import useRoadmapDepartments from '@/hooks/roadmap/useRoadmapDepartments';
import NotFound from '@/pages/exception/notFound';
import ServerError from '@/pages/exception/serverError';
import { useModalStore } from '@/stores/modalStore';
import type { TFreshman } from '@/types/roadmap/TRoadmap';
import { getErrorStatus } from '@/utils/error';

interface IFreshmanDepartmentStartProps {
  onSelect: (departmentId: number) => void;
}

/** 학과를 아직 고르지 않은 신입생이 처음 보는 화면 */
export function FreshmanDepartmentStart({ onSelect }: IFreshmanDepartmentStartProps) {
  const navigate = useNavigate();
  const { data, isPending, isError, error, refetch, isFetching } = useRoadmapDepartments();

  if (isPending || (isError && isFetching)) return <Loading />;
  if (isError) {
    const status = getErrorStatus(error);
    if (!status || status >= 500) return <ServerError error={error} source="roadmap" onRetry={() => refetch()} />;
    return <NotFound error={error} source="roadmap" />;
  }

  const isReady = data.departments.length > 0;
  return (
    <div className="mx-auto flex w-full max-w-160 flex-col items-center gap-8 px-4 py-10 break-keep text-coolgray-90 lg:py-20">
      <RoadmapIcon aria-hidden className="h-10 w-10 shrink-0 lg:h-20 lg:w-20" />
      <div className="flex flex-col gap-3 text-center">
        <h2 className="text-heading-4 lg:text-heading-2">
          {isReady ? '어느 학과에 입학하나요?' : '졸업 요건을 준비하고 있어요'}
        </h2>
        <p className="text-body-m text-coolgray-60">
          {isReady
            ? `${data.admissionYear}학번 졸업 요건으로 수강 계획을 세워 드려요.`
            : `${data.admissionYear}학번 졸업 요건이 등록되면 바로 로드맵을 만들 수 있어요.`}
        </p>
      </div>
      {isReady ? (
        <DepartmentSelect
          departments={data.departments}
          collegeName={null}
          departmentName={null}
          onSelect={(department) => onSelect(department.id)}
        />
      ) : (
        <Button className="w-40" onClick={() => navigate('/')}>
          홈으로
        </Button>
      )}
      <p className="text-center text-body-s text-coolgray-60">
        이미 성적이 있다면{' '}
        <button
          type="button"
          onClick={() => navigate('/upload')}
          className="min-h-10 cursor-pointer font-semibold underline underline-offset-3"
        >
          성적표 PDF 올리기
        </button>
      </p>
    </div>
  );
}

interface IFreshmanDepartmentBarProps {
  freshman: TFreshman;
  onChange: (departmentId: number) => void;
}

/** 로드맵 위에서 지금 학과를 보여 주고 바꾸는 줄 */
export function FreshmanDepartmentBar({ freshman, onChange }: IFreshmanDepartmentBarProps) {
  const openConfirm = useModalStore((state) => state.openConfirm);
  const { data } = useRoadmapDepartments();

  return (
    <section aria-label="학과 선택" className="mx-auto mb-7 w-full max-w-160 lg:mb-12">
      <DepartmentSelect
        departments={data?.departments ?? []}
        collegeName={freshman.collegeName}
        departmentName={freshman.departmentName}
        disabled={!data}
        onSelect={(department) =>
          openConfirm({
            title: '학과를 바꿀까요?',
            action: `새 학과: ${department.departmentName}`,
            description:
              '지금까지 담은 과목이 모두 빠지고, 새 학과의 졸업 요건으로 처음부터 다시 시작해요. 바꾼 뒤에는 되돌릴 수 없어요.',
            confirmText: '바꾸기',
            confirmVariant: 'alert',
            onConfirm: () => onChange(department.id),
          })
        }
      />
    </section>
  );
}
