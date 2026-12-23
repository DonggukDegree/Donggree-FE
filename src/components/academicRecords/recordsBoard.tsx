/**
 * [학업 정보 > 새 디자인] 기본 정보와 학기별 과목 목록
 * 과목을 누르면 시트에서 고친다. 고친 내용은 아래에 뜨는 저장 막대를 눌러야 서버에 반영된다.
 */
import { useState } from 'react';
import { Link, useBlocker } from 'react-router-dom';

import DepartmentSection from '@/components/academicRecords/departmentSection';
import RecordCourseSheet from '@/components/academicRecords/recordCourseSheet';
import RecordSemesterSheet from '@/components/academicRecords/recordSemesterSheet';
import Button from '@/components/common/inputs/button';
import StudyTabs from '@/components/common/navigation/studyTabs';
import PageIcon from '@/components/common/pageIcon';
import GradeChip from '@/components/report/gradeChip';
import RoadmapSheet from '@/components/roadmap/roadmapSheet';
import { FEATURES } from '@/constants/features';
import { GRADE_LABELS } from '@/constants/report/academicRecords';
import useRecordsDraft from '@/hooks/report/useRecordsDraft';
import useUnsavedChangesWarning from '@/hooks/useUnsavedChangesWarning';
import type { TEditCourse, TEditSemester } from '@/types/report/academicRecordsForm';
import type { TGetUserReportsResult, TReportMeta } from '@/types/report/TGetUserReports';
import { formatDateTime } from '@/utils/date';
import { formatGpa } from '@/utils/report/gradeTone';

type TSheet =
  | { type: 'course'; semesterId: string; course?: TEditCourse }
  | { type: 'semester'; semester?: TEditSemester }
  | null;

export default function RecordsBoard({ data }: { data: TGetUserReportsResult }) {
  const { meta } = data;
  const draft = useRecordsDraft(data);
  const [sheet, setSheet] = useState<TSheet>(null);
  const close = () => setSheet(null);
  useUnsavedChangesWarning(draft.isDirty);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => draft.isDirty && currentLocation.pathname !== nextLocation.pathname,
  );
  const sheetSemester =
    sheet?.type === 'course' ? draft.semesters.find((semester) => semester.id === sheet.semesterId) : undefined;

  return (
    <>
      <StudyTabs />
      <div className={`page-body flex flex-col ${draft.isDirty ? 'pb-28!' : ''}`}>
        <div className="page-heading page-heading-below flex flex-col">
          <h1 className="text-coolgray-90">
            <PageIcon name="academic-records" />
            학업 정보
          </h1>
        </div>

        <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-5">
          <div className="flex flex-col gap-3 lg:sticky lg:top-20">
            <MetaCard meta={meta} />
            {/* 수강 로드맵과 함께 공개한다. */}
            {FEATURES.ROADMAP && (
              <DepartmentSection
                meta={meta}
                editMode={draft.isDirty}
                className="surface flex flex-col items-center gap-3 p-5"
              />
            )}
            <Link
              to="/upload"
              className="surface flex min-h-14 items-center justify-between gap-3 px-5 text-[15px] text-coolgray-90"
            >
              성적표 새로 올리기
              <span aria-hidden="true" className="text-coolgray-30">
                ›
              </span>
            </Link>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 max-lg:mt-2">
              <div>
                <h2 className="text-heading-5 text-coolgray-90">수강 이력</h2>
              </div>
              <button
                type="button"
                onClick={() => setSheet({ type: 'semester' })}
                className="min-h-10 shrink-0 cursor-pointer rounded-xl border border-coolgray-20 bg-white px-3.5 text-button-s text-coolgray-90"
              >
                학기 추가
              </button>
            </div>
            {/* 최근 학기를 가장 많이 고치므로 위에 둔다. */}
            {draft.semesters.toReversed().map((semester) => (
              <SemesterCard
                key={semester.id}
                semester={semester}
                onEdit={() => setSheet({ type: 'semester', semester })}
                onOpenCourse={(course) => setSheet({ type: 'course', semesterId: semester.id, course })}
              />
            ))}
            <p className="px-1 text-body-s break-keep text-coolgray-90">여기 적힌 내용으로 졸업 판정을 해요.</p>
          </div>
        </div>
      </div>

      {draft.isDirty && (
        <div className="fixed inset-x-4 bottom-[calc(94px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-120 animate-fade-in items-center gap-2 rounded-[20px] border border-coolgray-20 bg-white p-2.5 pl-4 shadow-[0_10px_30px_#1c263826] lg:bottom-6">
          <p className="min-w-0 flex-1 text-body-s text-coolgray-90">저장하지 않은 변경이 있어요</p>
          <button
            type="button"
            disabled={draft.isSaving}
            onClick={draft.reset}
            className="min-h-11 shrink-0 cursor-pointer px-2.5 text-button-s text-coolgray-60"
          >
            되돌리기
          </button>
          <Button
            className="min-h-11 shrink-0 px-5"
            variant={draft.isSaving ? 'disabled' : 'primary'}
            onClick={draft.submit}
          >
            {draft.isSaving ? '저장 중' : '저장'}
          </Button>
        </div>
      )}

      {sheet?.type === 'course' && sheetSemester && (
        <RecordCourseSheet
          semesterName={sheetSemester.name}
          course={sheet.course}
          hasDualMajor1={Boolean(meta.dualMajor1)}
          onSave={(course) => draft.saveCourse(sheetSemester.id, course)}
          onRemove={sheet.course && (() => sheet.course && draft.removeCourse(sheetSemester.id, sheet.course.id))}
          onClose={close}
        />
      )}
      {sheet?.type === 'semester' && (
        <RecordSemesterSheet
          name={sheet.semester?.name}
          usedNames={draft.semesters.map((semester) => semester.name)}
          onSave={(name) => {
            if (sheet.semester) {
              if (name !== sheet.semester.name) draft.renameSemester(sheet.semester.id, name);
              close();
              return;
            }
            // 과목이 없는 학기는 저장되지 않으므로 바로 첫 과목을 넣게 한다.
            setSheet({ type: 'course', semesterId: draft.addSemester(name) });
          }}
          onRemove={
            sheet.semester &&
            (() => {
              if (sheet.semester) draft.removeSemester(sheet.semester.id);
              close();
            })
          }
          onClose={close}
        />
      )}
      {blocker.state === 'blocked' && (
        <RoadmapSheet
          title="저장하지 않고 나갈까요?"
          onClose={blocker.reset}
          footer={
            <>
              <button
                type="button"
                onClick={blocker.proceed}
                className="min-h-12 flex-1 cursor-pointer rounded-xl border border-coolgray-20 text-button-s text-alert"
              >
                저장 안 하고 나가기
              </button>
              <Button className="flex-1" onClick={blocker.reset}>
                계속 수정하기
              </Button>
            </>
          }
        >
          <p className="text-body-m text-coolgray-90">지금 나가면 고친 내용이 사라져요.</p>
        </RoadmapSheet>
      )}
    </>
  );
}

function MetaCard({ meta }: { meta: TReportMeta }) {
  const stats = [
    { label: '취득 학점', value: meta.totalCredits },
    { label: '평균 평점', value: formatGpa(meta.gpa) },
    { label: '전공 평점', value: formatGpa(meta.majorGpa) },
  ];
  const rows = [
    ['단과대학', meta.collegeName ?? '미기재'],
    ['교육과정', `${meta.admissionYear}년도 기준`],
    ['복수전공', [meta.dualMajor1, meta.dualMajor2].filter(Boolean).join(', ')],
    ['복수전공 평점', meta.dualMajor1 ? formatGpa(meta.dualMajor1Gpa) : ''],
    ['부전공', [meta.subMajor1, meta.subMajor2].filter(Boolean).join(', ')],
    ['마지막 수정', formatDateTime(meta.updatedAt).slice(0, 10)],
  ].filter(([, value]) => value);
  return (
    <section aria-label="기본 정보" className="surface flex flex-col gap-4 p-5">
      <div>
        <p className="text-heading-5 text-coolgray-90">{meta.department ?? '학과 미기재'}</p>
        <p className="text-body-s text-coolgray-60">
          {meta.academicStatus}, {meta.completedSemesters}학기 이수
        </p>
      </div>
      <dl className="grid grid-cols-3 divide-x divide-coolgray-20 rounded-2xl bg-coolgray-10 py-3.5 text-center">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse gap-0.5">
            <dt className="text-[13px] leading-5 text-coolgray-60">{stat.label}</dt>
            <dd className="text-[18px] leading-6 font-semibold text-coolgray-90 tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <dl className="flex flex-col gap-2 text-body-s">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="shrink-0 text-coolgray-60">{label}</dt>
            <dd className="text-right break-keep text-coolgray-90">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

interface ISemesterCardProps {
  semester: TEditSemester;
  onEdit: () => void;
  onOpenCourse: (course?: TEditCourse) => void;
}

function SemesterCard({ semester, onEdit, onOpenCourse }: ISemesterCardProps) {
  const credits = semester.courses.reduce((sum, course) => sum + course.credits, 0);
  return (
    <section aria-label={semester.name} className="surface px-5 pt-4 pb-2">
      <div className="flex items-center justify-between gap-3 pb-1">
        <h3 className="flex items-baseline gap-2 text-[16px] leading-6 font-semibold text-coolgray-90 tabular-nums">
          {semester.name}
          <span className="text-[13px] font-normal text-coolgray-60">{credits}학점</span>
        </h3>
        <button
          type="button"
          onClick={onEdit}
          className="-mr-2 min-h-10 cursor-pointer px-2 text-[13px] text-coolgray-60"
          aria-label={`${semester.name} 학기 수정`}
        >
          학기 수정
        </button>
      </div>
      <ul className="divide-y divide-coolgray-10">
        {semester.courses.map((course) => (
          <li key={course.id}>
            <button
              type="button"
              onClick={() => onOpenCourse(course)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 py-3 text-left"
            >
              <span className="min-w-0">
                <span className="block text-[15px] leading-5.5 break-keep text-coolgray-90">{course.courseName}</span>
                <span className="block text-[13px] leading-5 text-coolgray-60">
                  {[course.category, course.area, course.courseCode, course.retake === 'O' && '재수강']
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-[13px] text-coolgray-60 tabular-nums">
                {course.credits}학점
                <GradeChip grade={GRADE_LABELS[course.grade] ?? course.grade} />
                <span aria-hidden="true" className="text-coolgray-30">
                  ›
                </span>
              </span>
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => onOpenCourse()}
            className="min-h-12 w-full cursor-pointer text-left text-[14px] text-primary-90"
          >
            + 과목 추가
          </button>
        </li>
      </ul>
    </section>
  );
}
