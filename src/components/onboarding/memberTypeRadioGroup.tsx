/**
 * [온보딩·프로필] 회원 유형 라디오
 * 동국대 학생·교직원·외부인 중 하나를 고른다. 기본 선택이 없어 value가 null이면 아무것도 체크되지 않는다.
 * 프로필에서는 바꿀 수 없는 유형을 disabled로 잠그고 현재 유형만 체크해 보여준다.
 */
import { MEMBER_TYPE_OPTIONS } from '@/constants/memberType';
import type { TSelectableMemberType } from '@/types/user/TGetUserInfo';

interface IMemberTypeRadioGroupProps {
  name: string;
  value: TSelectableMemberType | null;
  onChange: (value: TSelectableMemberType) => void;
  disabled?: boolean;
  // 고를 수 없는 유형. (예: 외부인 프로필은 학생·교직원·외부인 모두 고를 수 있고, 그 밖의 회원은 전체 잠금)
  isOptionDisabled?: (value: TSelectableMemberType) => boolean;
}

export default function MemberTypeRadioGroup({
  name,
  value,
  onChange,
  disabled = false,
  isOptionDisabled,
}: IMemberTypeRadioGroupProps) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-body-m">회원 유형</legend>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {MEMBER_TYPE_OPTIONS.map((option) => {
          const optionDisabled = disabled || Boolean(isOptionDisabled?.(option.value));
          return (
            <label
              key={option.value}
              className={`flex items-center gap-2 ${optionDisabled ? 'cursor-not-allowed text-coolgray-60' : 'cursor-pointer'}`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                disabled={optionDisabled}
                onChange={() => onChange(option.value)}
                className="w-4 h-4 accent-primary-60 disabled:cursor-not-allowed"
              />
              <span className="text-body-m">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
