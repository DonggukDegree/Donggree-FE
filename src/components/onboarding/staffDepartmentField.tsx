/**
 * [온보딩·프로필] 교직원 담당 학과 입력칸
 * 교직원을 고른 경우에만 보여준다. 관리자가 승인할 때 누구인지 식별하는 용도라 형식 없이 자유롭게 적는다.
 */
import TextField from '@/components/common/inputs/textField';
import { STAFF_DEPARTMENT_MAX_LENGTH } from '@/utils/validators';

interface IStaffDepartmentFieldProps {
  value: string;
  error: string;
  onChange: (value: string) => void;
  onBlur: (value: string) => void;
}

export default function StaffDepartmentField({ value, error, onChange, onBlur }: IStaffDepartmentFieldProps) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-body-m text-coolgray-90">담당 학과</span>
      <TextField
        placeholder="예: 컴퓨터·AI학부"
        value={value}
        maxLength={STAFF_DEPARTMENT_MAX_LENGTH}
        onChange={(event) => onChange(event.target.value)}
        onBlur={(event) => onBlur(event.target.value)}
        error={error}
      />
    </label>
  );
}
