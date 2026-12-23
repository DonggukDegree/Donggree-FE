/**
 * [공용] 단과대학과 학과, 과정 선택
 * 단과대학을 고르면 그 안의 학과만 보여 준다. 심화과정과 일반과정을 나누는 공학인증 학과면 과정까지 골라야 한다.
 * 고른 학과는 바로 반영하지 않고 onSelect로만 알리므로, 확인 모달을 취소하면 원래 학과가 그대로 남는다.
 */
import { useState } from 'react';

import Select from '@/components/common/inputs/select';
import { REQUIREMENT_TRACK_LABEL } from '@/constants/requirementTrack';
import type { TDepartmentOption, TStudentTrack } from '@/types/department';

interface IDepartmentSelectProps {
  departments: TDepartmentOption[];
  collegeName: string | null; // 지금 학과의 단과대학
  departmentName: string | null; // 지금 학과
  track: TStudentTrack | null; // 지금 과정
  disabled?: boolean;
  onSelect: (department: TDepartmentOption, track: TStudentTrack | null) => void;
}

// 세 칸이 휴대폰에서도 한 줄에 들어가도록 좁은 화면에서는 글자와 안쪽 여백을 줄인다.
const SELECT_CLASS = 'text-ellipsis max-sm:pr-7 max-sm:text-sm';

export default function DepartmentSelect({
  departments,
  collegeName,
  departmentName,
  track,
  disabled = false,
  onSelect,
}: IDepartmentSelectProps) {
  const [pickedCollege, setPickedCollege] = useState<string | null>(null);
  const [picked, setPicked] = useState<TDepartmentOption | null>(null); // 과정을 아직 고르지 않은 학과
  const college = pickedCollege ?? collegeName;
  const colleges = [...new Set(departments.map((department) => department.collegeName))];
  const options = departments.filter((department) => department.collegeName === college);
  const currentName = college === collegeName ? departmentName : null;
  const shown = picked ?? options.find((department) => department.departmentName === currentName);

  const pickDepartment = (department: TDepartmentOption) => {
    // 과정을 고르다가 지금 학과로 돌아오면 바꾼 것이 없다.
    if (department.departmentName === currentName) {
      setPicked(null);
      return;
    }
    if (department.tracks.length > 1) {
      setPicked(department);
      return;
    }
    setPicked(null);
    onSelect(department, department.tracks[0] ?? null);
  };

  return (
    <div className="flex w-full flex-wrap justify-center gap-x-1.5 gap-y-2 sm:gap-x-2">
      <div className="w-27 shrink-0 sm:w-40">
        <Select
          aria-label="단과대학"
          className={SELECT_CLASS}
          options={colleges}
          placeholder="단과대학"
          value={college ?? ''}
          disabled={disabled}
          onChange={(event) => {
            setPickedCollege(event.target.value);
            setPicked(null);
          }}
        />
      </div>
      <div className="min-w-0 flex-1 sm:max-w-64">
        <Select
          aria-label="학과"
          className={SELECT_CLASS}
          options={options.map((department) => department.departmentName)}
          placeholder="학과"
          value={picked?.departmentName ?? currentName ?? ''}
          disabled={disabled || !college}
          onChange={(event) => {
            const department = options.find((option) => option.departmentName === event.target.value);
            if (department) pickDepartment(department);
          }}
        />
      </div>
      {shown && shown.tracks.length > 0 && (
        <div className="w-23 shrink-0 sm:w-28">
          <Select
            aria-label="과정"
            className={SELECT_CLASS}
            options={shown.tracks.map((option) => REQUIREMENT_TRACK_LABEL[option])}
            placeholder="과정"
            value={!picked && track ? REQUIREMENT_TRACK_LABEL[track] : ''}
            disabled={disabled}
            onChange={(event) => {
              const next = shown.tracks.find((option) => REQUIREMENT_TRACK_LABEL[option] === event.target.value);
              if (!next) return;
              setPicked(null);
              onSelect(shown, next);
            }}
          />
        </div>
      )}
      {picked && (
        <p role="status" className="w-full text-center text-body-s break-keep text-coolgray-60">
          심화과정과 일반과정 중 하나를 골라 주세요.
        </p>
      )}
    </div>
  );
}
