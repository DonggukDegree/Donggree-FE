/**
 * [온보딩·프로필] 회원 유형 라디오
 * 동국대 학생·교직원·외부인 중 하나를 고른다. 기본 선택이 없어 value가 null이면 아무것도 체크되지 않는다.
 * 프로필에서는 바꿀 수 없는 유형을 disabled로 잠그고 현재 유형만 체크해 보여준다.
 * 고르면 주황색으로 채워지는 커스텀 라디오(신고 사유 라디오와 같은 모양)다.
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
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 max-[360px]:gap-x-2">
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
                // 신고 사유 라디오와 같은 모양. 기본 라디오 강조색 대신 테두리·주황 채움·가운데 흰 테를 직접 그린다.
                // 잠긴 유형도 현재 유형이 보이도록 체크 표시는 유지하고 흐리게만 한다.
                className="h-4 w-4 shrink-0 cursor-pointer appearance-none rounded-full border-[1.5px] border-coolgray-30 checked:border-primary-60 checked:bg-primary-60 checked:shadow-[inset_0_0_0_3px_white] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-60 disabled:cursor-not-allowed disabled:bg-coolgray-10 disabled:checked:border-primary-60/50 disabled:checked:bg-primary-60/50"
              />
              <span className="text-body-m">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
