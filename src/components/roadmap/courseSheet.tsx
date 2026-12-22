/** [수강 로드맵] 담은 과목 상세. 바꾸는 즉시 계획에 반영된다. */
import type { ReactNode } from 'react';

import Button from '@/components/common/inputs/button';
import CreditStepper from '@/components/roadmap/creditStepper';
import RoadmapSheet from '@/components/roadmap/roadmapSheet';
import { INPUT_CLASS } from '@/constants/inputStyles';
import type { TRoadmapEditor } from '@/hooks/roadmap/useRoadmapEditor';
import type { TRoadmapCourse } from '@/types/roadmap/TRoadmap';
import { courseCodeHint, normalizeCourseCode } from '@/utils/roadmap/courseCode';
import { courseTypeName, parseRequirementKey, requirementLabel } from '@/utils/roadmap/requirement';

interface ICourseSheetProps {
  course: TRoadmapCourse;
  editor: TRoadmapEditor;
  onClose: () => void;
}

const NAME_MAX_LENGTH = 50;
const HINT_COLOR = { default: 'text-coolgray-60', ok: 'text-chip-green', bad: 'text-alert' };

export default function CourseSheet({ course, editor, onClose }: ICourseSheetProps) {
  const { kind, courseType } = parseRequirementKey(course.requirementKey);
  const isRequired = kind === 'REQUIRED';
  const label = requirementLabel(course.requirementKey);
  const title = isRequired
    ? course.name || label
    : label.startsWith(courseTypeName(courseType))
      ? label
      : `${courseTypeName(courseType)}, ${label}`;
  // 저장 응답이 지금 입력한 학수번호의 결과일 때만 보여 준다.
  const isEvaluated = editor.evaluated.plan.courses.some(
    (candidate) => candidate.id === course.id && candidate.courseCode === course.courseCode,
  );
  const result = editor.evaluated.courseResults.find((candidate) => candidate.id === course.id) ?? null;
  const hint = courseCodeHint(course.courseCode, isEvaluated ? result : null);
  const update = (patch: Partial<TRoadmapCourse>) => editor.updateCourse(course.id, patch);

  return (
    <RoadmapSheet
      title={title}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              editor.removeCourse(course.id);
              onClose();
            }}
            className="min-h-12 shrink-0 cursor-pointer rounded-sm border border-coolgray-20 px-5 text-[15px] font-semibold text-alert"
          >
            계획에서 빼기
          </button>
          <Button className="flex-1" onClick={onClose}>
            완료
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4.5"
        onSubmit={(event) => {
          event.preventDefault();
          onClose();
        }}
      >
        {result?.warnings.map((warning) => (
          <p key={warning} className="break-keep rounded-md bg-chip-red-bg px-3 py-2.5 text-body-s text-alert">
            {warning}
          </p>
        ))}
        {!isRequired && (
          <>
            <Field label="들을 과목" htmlFor="roadmap-name">
              <input
                id="roadmap-name"
                value={course.name}
                maxLength={NAME_MAX_LENGTH}
                placeholder="아직 몰라도 괜찮아요"
                autoComplete="off"
                onChange={(event) => update({ name: event.target.value })}
                className={`${INPUT_CLASS} border-coolgray-20 focus:border-primary-60`}
              />
            </Field>
            <Field label="학수번호" optional htmlFor="roadmap-code">
              <input
                id="roadmap-code"
                value={course.courseCode}
                placeholder="예: CSE4007"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-describedby="roadmap-code-hint"
                onChange={(event) => update({ courseCode: normalizeCourseCode(event.target.value) })}
                className={`${INPUT_CLASS} border-coolgray-20 focus:border-primary-60`}
              />
              <p
                id="roadmap-code-hint"
                aria-live="polite"
                className={`mt-1.5 break-keep text-[13px] leading-4.5 ${HINT_COLOR[hint.tone]}`}
              >
                {hint.text}
              </p>
            </Field>
          </>
        )}
        <Field label="학점">
          <CreditStepper
            wide
            label={`${title} 학점`}
            credits={course.credits}
            disabled={isRequired}
            onChange={(credits) => update({ credits })}
          />
        </Field>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] font-medium">
          <input
            type="checkbox"
            checked={course.english}
            onChange={(event) => update({ english: event.target.checked })}
            className="h-5 w-5 accent-primary-60"
          />
          영어 강의예요
        </label>
        <Field label="못 잡으면 들을 과목" optional htmlFor="roadmap-alternative">
          <input
            id="roadmap-alternative"
            value={course.alternative}
            maxLength={NAME_MAX_LENGTH}
            autoComplete="off"
            aria-describedby="roadmap-alternative-hint"
            onChange={(event) => update({ alternative: event.target.value })}
            className={`${INPUT_CLASS} border-coolgray-20 focus:border-primary-60`}
          />
          <p id="roadmap-alternative-hint" className="mt-1.5 break-keep text-[13px] leading-4.5 text-coolgray-60">
            수강신청 날 바로 볼 수 있게 과목 아래에 보여드려요.
          </p>
        </Field>
        {/* 입력칸이 여러 개면 제출 버튼이 있어야 Enter로 닫힌다. */}
        <button type="submit" hidden />
      </form>
    </RoadmapSheet>
  );
}

interface IFieldProps {
  label: string;
  optional?: boolean;
  htmlFor?: string;
  children: ReactNode;
}

function Field({ label, optional, htmlFor, children }: IFieldProps) {
  const Label = htmlFor ? 'label' : 'p';
  return (
    <div>
      <Label {...(htmlFor && { htmlFor })} className="mb-2 block text-sm leading-5 font-semibold">
        {label}
        {optional && <span className="font-normal text-coolgray-60"> (선택)</span>}
      </Label>
      {children}
    </div>
  );
}
