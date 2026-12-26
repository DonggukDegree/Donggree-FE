// [만다라트] 선택한 큰 목표가 없으면 전체 실천을 집계한다.
import type { TPlan } from '@/types/mandalart/TMandalart';
import { progress } from '@/utils/mandalart/progress';

export default function Progress({ plan, group }: { plan: Pick<TPlan, 'goals' | 'done'>; group?: number }) {
  const { completed, total, percent } = progress(plan, group);
  const label = group === undefined ? '전체' : plan.goals[group]?.[0] || '큰 목표 ' + (group + 1);
  return (
    <div className="mt-3 grid w-full gap-1.5 text-sm font-medium tabular-nums">
      <div className="flex items-center justify-between gap-2">
        <span>
          {label} 달성률 <strong className="text-[var(--a,#436927)]">{percent}%</strong>
        </span>
        <span className="shrink-0 text-xs font-normal opacity-75">
          {total ? completed + ' / ' + total + '개' : '세부 목표를 적어 보세요'}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label + ' 달성률'}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-full bg-current/10"
      >
        <div
          className="h-full rounded-full bg-[var(--a,#78a649)] motion-safe:transition-[width]"
          style={{ width: percent + '%' }}
        />
      </div>
    </div>
  );
}
