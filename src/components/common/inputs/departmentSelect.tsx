/**
 * [공용] 단과대학과 학과 선택
 * 단과대학을 고르면 그 안의 학과만 보여 준다. 고른 학과는 바로 반영하지 않고 onSelect로만 알리므로,
 * 확인 모달을 취소하면 원래 학과가 그대로 남는다.
 */
import { useState } from 'react';

import Select from '@/components/common/inputs/select';
import type { TDepartmentOption } from '@/types/department';

interface IDepartmentSelectProps {
  departments: TDepartmentOption[];
  collegeName: string | null; // 지금 학과의 단과대학
  departmentName: string | null; // 지금 학과
  disabled?: boolean;
  onSelect: (department: TDepartmentOption) => void;
}

export default function DepartmentSelect({
  departments,
  collegeName,
  departmentName,
  disabled = false,
  onSelect,
}: IDepartmentSelectProps) {
  const [pickedCollege, setPickedCollege] = useState<string | null>(null);
  const college = pickedCollege ?? collegeName;
  const colleges = [...new Set(departments.map((department) => department.collegeName))];
  const options = departments.filter((department) => department.collegeName === college);

  return (
    <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
      <Select
        aria-label="단과대학"
        options={colleges}
        placeholder="단과대학 선택"
        value={college ?? ''}
        disabled={disabled}
        onChange={(event) => setPickedCollege(event.target.value)}
      />
      <Select
        aria-label="학과"
        options={options.map((department) => department.departmentName)}
        placeholder="학과 선택"
        value={(college === collegeName && departmentName) || ''}
        disabled={disabled || !college}
        onChange={(event) => {
          const picked = options.find((department) => department.departmentName === event.target.value);
          if (picked) onSelect(picked);
        }}
      />
    </div>
  );
}
