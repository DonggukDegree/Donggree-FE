/**
 * [수강 로드맵] 남은 요건
 * 이수구분별 남은 요건을 학기에 담는다. PC는 끌어다 놓거나 눌러서 학기를 고르고, 모바일은 보고 있는 학기에 바로 담는다.
 */
import type { DragEvent } from 'react';

import Checkbox from '@/components/roadmap/checkbox';
import CreditStepper from '@/components/roadmap/creditStepper';
import DragGrip from '@/components/roadmap/dragGrip';
import type { TRoadmapEditor } from '@/hooks/roadmap/useRoadmapEditor';
import type { TRequirementItem } from '@/types/roadmap/TRoadmap';
import type { TGroupProgress, TItemProgress } from '@/utils/roadmap/requirement';
import { placedCourse, semesterCredits } from '@/utils/roadmap/requirement';
import { semesterLabel } from '@/utils/roadmap/semester';

interface IRequirementTrayProps {
  editor: TRoadmapEditor;
  activeSemester: string;
  isWide: boolean;
  onStepSemester: (step: 1 | -1) => void;
  onPick: (row: TItemProgress) => void;
  onDragStart: (event: DragEvent, row: TItemProgress) => void;
  onDragEnd: () => void;
}

const describeRequired = (item: TRequirementItem, names: Map<string, string>) => {
  const before = item.prerequisiteKeys.map((key) => names.get(key)).filter(Boolean);
  return before.length > 0 ? `필수, ${before.join(', ')} 다음` : '필수';
};

const isFilled = ({ item, left }: TItemProgress) => item.kind === 'AREA' && left === 0;

const describe = ({ item, left }: TItemProgress, names: Map<string, string>) => {
  if (item.kind === 'REQUIRED') return describeRequired(item, names);
  if (left > 0) return `${left}학점 더 필요`;
  if (item.kind === 'AREA') return '다 채웠어요. 더 담아도 돼요';
  return '선택';
};

export default function RequirementTray({
  editor,
  activeSemester,
  isWide,
  onStepSemester,
  onPick,
  onDragStart,
  onDragEnd,
}: IRequirementTrayProps) {
  const { plan, goals, progress, evaluated } = editor;
  const index = plan.semesters.findIndex((semester) => semester.id === activeSemester);
  const names = new Map(evaluated.groups.flatMap((group) => group.items.map((item) => [item.key, item.name])));

  return (
    <>
      <div className="sticky top-[calc(var(--mobile-header,3.5rem)+var(--meter-height,0px))] z-2 rounded-t-lg redesign:rounded-t-3xl border-b border-coolgray-20 bg-white px-2 py-1.5 lg:top-0 lg:px-4 lg:pt-4 lg:pb-3">
        <div className="hidden lg:block">
          <h3 className="text-lg leading-6.5 font-bold">남은 요건</h3>
          <p className="text-body-s text-coolgray-60 redesign:hidden">학기로 끌어다 놓으세요.</p>
        </div>
        <div className="flex items-center justify-between tabular-nums lg:hidden">
          <StepButton label="이전 학기" disabled={index <= 0} onClick={() => onStepSemester(-1)}>
            ‹
          </StepButton>
          <p className="text-center">
            <b className="block text-[17px] font-semibold">
              {index < 0 ? '아직 학기가 없어요' : `${semesterLabel(activeSemester)}에 담기`}
            </b>
            <span className="block text-[13px] leading-4.5 text-coolgray-60">
              {index < 0
                ? '위에서 학기를 추가해 주세요.'
                : `${semesterCredits(plan, activeSemester)} / ${goals[activeSemester]}학점`}
            </span>
          </p>
          <StepButton label="다음 학기" disabled={index >= plan.semesters.length - 1} onClick={() => onStepSemester(1)}>
            ›
          </StepButton>
        </div>
      </div>

      <h3 className="px-4 pt-5 text-heading-5 font-bold lg:hidden">남은 요건</h3>
      {progress.groups.map((group) => (
        <section key={group.group.courseType} className="border-b border-coolgray-10 px-4 pt-4 pb-1.5">
          <div className="mb-1 flex items-center justify-between gap-2">
            <h4 className="text-heading-6 font-bold">{group.group.name}</h4>
            <GroupStatus group={group} />
          </div>
          <ul>
            {group.items.map((row) => {
              const { item } = row;
              const placed = item.kind === 'REQUIRED' && placedCourse(evaluated, plan, item.key);
              if (placed) {
                return (
                  <li
                    key={item.key}
                    className="flex min-h-15 items-center gap-2.5 border-coolgray-10 py-2.5 not-first:border-t"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] leading-5.5 font-medium text-coolgray-60">{item.name}</p>
                      <p className="text-[13px] leading-4.5 text-chip-green tabular-nums">
                        {semesterLabel(placed.semester)}에 담음
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`${item.name} 빼기`}
                      onClick={() => editor.removeCourse(placed.id)}
                      className="min-h-10 cursor-pointer px-1 text-sm font-medium text-coolgray-60 underline underline-offset-3"
                    >
                      빼기
                    </button>
                  </li>
                );
              }
              const label = item.kind === 'FREE' ? `${group.group.name} ${item.name}` : item.name;
              const text = (
                <>
                  <span className="block text-[15px] leading-5.5 font-medium">{item.name}</span>
                  <span
                    className={`block text-[13px] leading-4.5 tabular-nums ${isFilled(row) ? 'text-chip-green' : 'text-coolgray-60'}`}
                  >
                    {describe(row, names)}
                  </span>
                </>
              );
              return (
                <li
                  key={item.key}
                  draggable={isWide}
                  onDragStart={(event) => onDragStart(event, row)}
                  onDragEnd={onDragEnd}
                  className="flex min-h-15 items-center gap-2.5 border-coolgray-10 py-2.5 not-first:border-t max-lg:flex-wrap max-[359px]:gap-1.5 lg:cursor-grab lg:hover:bg-primary-30"
                >
                  <DragGrip />
                  {isWide ? (
                    <button
                      type="button"
                      aria-label={`${label} 담을 학기 고르기`}
                      onClick={() => onPick(row)}
                      className="min-w-0 flex-1 cursor-pointer break-keep text-left"
                    >
                      {text}
                    </button>
                  ) : (
                    <div className="min-w-0 flex-1 break-keep">{text}</div>
                  )}
                  <CreditStepper
                    label={`${label} 담을 학점`}
                    credits={editor.amountOf(row)}
                    onChange={(credits) => editor.setAmount(item.key, credits)}
                  />
                  <button
                    type="button"
                    aria-label={`${label} ${semesterLabel(activeSemester)}에 담기`}
                    onClick={() => editor.addCourse(row, activeSemester, 'button')}
                    className="min-h-11 min-w-16 cursor-pointer rounded-sm redesign:rounded-xl border border-primary-60 px-3.5 text-sm font-semibold text-primary-90 max-[359px]:min-w-13 max-[359px]:px-2.5 lg:hidden"
                  >
                    담기
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {evaluated.checks.length > 0 && <CheckList editor={editor} />}
    </>
  );
}

function GroupStatus({ group }: { group: TGroupProgress }) {
  const { before, left, over, items } = group;
  // 필요한 학점도 요건도 없던 일반교양은 상태를 표시하지 않는다.
  if (before === 0 && items.every(({ item }) => item.kind === 'FREE')) return null;
  if (left === 0) {
    return (
      <span className="shrink-0 rounded-xl bg-chip-green-bg px-2.5 py-0.5 text-[13px] leading-5 font-medium text-chip-green tabular-nums">
        충족 예정{over > 0 ? `, ${over}학점 초과` : ''}
      </span>
    );
  }
  return (
    <span className="shrink-0 text-sm text-coolgray-60 tabular-nums">
      {before > left && `${before} → `}
      <b className="font-bold text-primary-90">{left}학점</b> 남음
    </span>
  );
}

function CheckList({ editor }: { editor: TRoadmapEditor }) {
  const { evaluated, plan, toggleCheck } = editor;
  return (
    <section className="px-4 pt-4 pb-3">
      <h4 className="text-heading-6 font-bold">직접 확인할 요건</h4>
      <p className="mt-1 break-keep text-[13px] leading-4.5 text-coolgray-60 redesign:hidden">
        계획에 반영했다면 체크해 주세요. 학수번호나 영어 강의로 확인되면 자동으로 체크돼요.
      </p>
      <ul className="mt-1">
        {evaluated.checks.map((check) => {
          const checked = check.satisfied || plan.checkedKeys.includes(check.key);
          return (
            <li key={check.key}>
              <label
                className={`flex min-h-11 items-start gap-2.5 py-2.5 text-[15px] leading-5.5 break-keep ${check.satisfied ? '' : 'cursor-pointer'}`}
              >
                <Checkbox
                  checked={checked}
                  disabled={check.satisfied}
                  onChange={() => toggleCheck(check.key)}
                  className="mt-px"
                />
                <span>
                  <span className={checked ? 'text-coolgray-60 line-through' : ''}>{check.name}</span>
                  {check.satisfied && (
                    <span className="block text-[13px] leading-4.5 text-chip-green">계획에서 확인했어요</span>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface IStepButtonProps {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: string;
}

function StepButton({ label, disabled, onClick, children }: IStepButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="h-11 w-11 cursor-pointer text-[28px] leading-none disabled:cursor-not-allowed disabled:text-coolgray-20"
    >
      {children}
    </button>
  );
}
