/** [학업 정보 > 새 디자인] 과목 하나를 넣거나 고치는 시트. 완료를 눌러야 초안에 반영된다. */
import { type ReactNode, useState } from 'react';

import Button from '@/components/common/inputs/button';
import Select from '@/components/common/inputs/select';
import TextField from '@/components/common/inputs/textField';
import Checkbox from '@/components/roadmap/checkbox';
import RoadmapSheet from '@/components/roadmap/roadmapSheet';
import { ALLOWED_GRADES, COURSE_TYPE_OPTIONS, GRADE_LABELS } from '@/constants/report/academicRecords';
import type { TEditCourse } from '@/types/report/academicRecordsForm';
import { buildCourseUpdate, isSameCourse, type TCourseInput } from '@/utils/report/academicRecordsForm';

const EMPTY_COURSE: TCourseInput = {
  category: '',
  courseCode: '',
  courseName: '',
  credits: 3,
  grade: '',
  area: '',
  retake: 'X',
};

interface IRecordCourseSheetProps {
  semesterName: string;
  course?: TEditCourse; // 없으면 새 과목
  hasDualMajor1: boolean;
  onSave: (course: TCourseInput) => void;
  onRemove?: () => void;
  onClose: () => void;
}

const Field = ({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) => (
  <div>
    {htmlFor ? (
      <label htmlFor={htmlFor} className="mb-1.5 block text-body-s text-coolgray-60">
        {label}
      </label>
    ) : (
      <p className="mb-1.5 text-body-s text-coolgray-60">{label}</p>
    )}
    {children}
  </div>
);

export default function RecordCourseSheet({
  semesterName,
  course,
  hasDualMajor1,
  onSave,
  onRemove,
  onClose,
}: IRecordCourseSheetProps) {
  const [form, setForm] = useState<TCourseInput>(course ?? EMPTY_COURSE);
  const update = (patch: Partial<TEditCourse>) => setForm((prev) => ({ ...prev, ...patch }));
  // 저장할 때와 같은 규칙으로 이 과목만 미리 확인한다.
  const isValid = buildCourseUpdate([
    { id: 'check', name: semesterName, courses: [{ ...form, id: form.id ?? 'new' }] },
  ]).ok;

  const save = () => {
    if (!isValid) return;
    if (!course || !isSameCourse(course, form)) onSave(form);
    onClose();
  };

  return (
    <RoadmapSheet
      title={course ? '과목 수정' : `${semesterName} 과목 추가`}
      onClose={onClose}
      footer={
        <>
          {onRemove && (
            <button
              type="button"
              onClick={() => {
                onRemove();
                onClose();
              }}
              className="min-h-12 shrink-0 cursor-pointer rounded-xl border border-coolgray-20 px-5 text-button-s text-alert"
            >
              삭제
            </button>
          )}
          <Button className="flex-1" variant={isValid ? 'primary' : 'disabled'} onClick={save}>
            완료
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Field label="과목명" htmlFor="record-name">
          <TextField
            id="record-name"
            className="w-full"
            autoComplete="off"
            value={form.courseName}
            onChange={(event) => update({ courseName: event.target.value })}
          />
        </Field>
        <div className="grid grid-cols-[minmax(0,1fr)_88px] gap-3">
          <Field label="학수번호" htmlFor="record-code">
            <TextField
              id="record-code"
              className="w-full"
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="예: CSE4007"
              value={form.courseCode}
              onChange={(event) =>
                update({
                  courseCode: event.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 8),
                })
              }
            />
          </Field>
          <Field label="학점" htmlFor="record-credits">
            <TextField
              id="record-credits"
              className="w-full"
              inputMode="numeric"
              autoComplete="off"
              value={form.credits}
              onChange={(event) => update({ credits: Number(event.target.value.replace(/\D/g, '').slice(0, 2)) })}
            />
          </Field>
        </div>
        <Field label="성적">
          <div role="group" aria-label="성적" className="grid grid-cols-6 gap-1.5">
            {ALLOWED_GRADES.map((grade) => (
              <button
                key={grade}
                type="button"
                aria-pressed={form.grade === grade}
                onClick={() => update({ grade })}
                className={`h-10 cursor-pointer rounded-lg border text-[14px] whitespace-nowrap ${
                  form.grade === grade
                    ? 'border-primary-60 bg-primary-30 font-medium text-primary-90'
                    : 'border-coolgray-20 text-coolgray-90'
                } ${grade === 'F' || grade === 'NP' ? 'text-[12px]' : ''}`}
              >
                {GRADE_LABELS[grade] ?? grade}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="이수 구분" htmlFor="record-category">
            <Select
              id="record-category"
              className="pl-4!"
              options={COURSE_TYPE_OPTIONS.filter((type) => type !== '복수1' || hasDualMajor1)}
              value={form.category}
              onChange={(event) => update({ category: event.target.value })}
            />
          </Field>
          <Field label="이수 영역 (선택)" htmlFor="record-area">
            <TextField
              id="record-area"
              className="w-full"
              autoComplete="off"
              value={form.area}
              onChange={(event) => update({ area: event.target.value })}
            />
          </Field>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]">
          <Checkbox
            checked={form.retake === 'O'}
            onChange={(event) => update({ retake: event.target.checked ? 'O' : 'X' })}
          />
          재수강한 과목이에요
        </label>
        <button type="submit" hidden />
      </form>
    </RoadmapSheet>
  );
}
