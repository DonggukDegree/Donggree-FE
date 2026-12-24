/**
 * [온보딩] 이름·회원 유형·학번 입력 모달
 * 온보딩 화면(/onboarding)에서 전역 모달로 열린다. 닫기 버튼이 없어 건너뛸 수 없으며,
 * 제출에 성공하면 useOnboarding이 사용자 정보를 무효화하고 홈으로 보낸다.
 * 회원 유형은 기본 선택 없이 반드시 고르고, 동국대 학생만 학번을 입력한다(외부인은 학번 칸 비활성).
 * 교직원은 학번 대신 담당 학과를 입력한다.
 */
import { useState } from 'react';

import Button from '@/components/common/inputs/button';
import TextField from '@/components/common/inputs/textField';
import MemberTypeRadioGroup from '@/components/onboarding/memberTypeRadioGroup';
import StaffDepartmentField from '@/components/onboarding/staffDepartmentField';
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '@/constants/links';
import useOnboarding from '@/hooks/auth/useOnboarding';
import { useModalStore } from '@/stores/modalStore';
import type { TSelectableMemberType } from '@/types/user/TGetUserInfo';
import {
  requiresStudentId,
  staffDepartmentFor,
  studentIdFor,
  validateStaffDepartmentFor,
  validateStudentIdFor,
} from '@/utils/user/memberType';
import { validateName } from '@/utils/validators';

// 학번 칸 안내. 유형을 고르기 전과 학생이 아닌 경우를 구분해 왜 비활성인지 알려 준다.
const studentIdPlaceholder = (memberType: TSelectableMemberType | null) => {
  if (memberType === null) return '회원 유형을 먼저 선택해주세요';
  return requiresStudentId(memberType) ? '2023123456' : '동국대 학생만 입력해요';
};

export default function OnBoardingModal() {
  const { type, closeModal } = useModalStore();
  const { mutate: submitOnboarding, isPending } = useOnboarding();
  const [name, setName] = useState('');
  // 기본 선택 없음. 고르기 전에는 제출할 수 없다.
  const [memberType, setMemberType] = useState<TSelectableMemberType | null>(null);
  const [studentId, setStudentId] = useState('');
  const [staffDepartment, setStaffDepartment] = useState('');
  // 필드별 에러 메시지와, 한 번이라도 포커스가 빠진(=검증을 시작할) 필드 여부
  const [nameError, setNameError] = useState('');
  const [studentIdError, setStudentIdError] = useState('');
  const [staffDepartmentError, setStaffDepartmentError] = useState('');
  const [touched, setTouched] = useState({ name: false, studentId: false, staffDepartment: false });
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedAge, setAgreedAge] = useState(false);

  if (type !== 'onboarding') return null;

  const studentIdRequired = requiresStudentId(memberType);
  const isStaff = memberType === 'STAFF';

  // 이름 입력 변경: 이미 검증이 시작된 필드면 입력하는 즉시 에러를 다시 계산해 갱신한다.
  const handleNameChange = (value: string) => {
    setName(value);
    if (touched.name) setNameError(validateName(value));
  };

  // 회원 유형 변경: 학생이 아니면 학번 칸을 비우고 검증 상태도 초기화한다.
  const handleMemberTypeChange = (next: TSelectableMemberType) => {
    setMemberType(next);
    if (requiresStudentId(next)) return;
    setStudentId('');
    setStudentIdError('');
    setTouched((prev) => ({ ...prev, studentId: false }));
  };

  // 학번 입력 변경: 동일하게 검증이 시작된 경우에만 실시간 재검증한다.
  const handleStudentIdChange = (value: string) => {
    setStudentId(value);
    if (touched.studentId) setStudentIdError(validateStudentIdFor(memberType, value));
  };

  const handleStaffDepartmentChange = (value: string) => {
    setStaffDepartment(value);
    if (touched.staffDepartment) setStaffDepartmentError(validateStaffDepartmentFor(memberType, value));
  };

  const handleStaffDepartmentBlur = (value: string) => {
    setTouched((prev) => ({ ...prev, staffDepartment: true }));
    setStaffDepartmentError(validateStaffDepartmentFor(memberType, value));
  };

  // 포커스가 빠지는 순간 검증을 시작(touched=true)하고 에러를 표시한다.
  // 상태(name/studentId) 대신 이벤트의 최신 값을 직접 받아 stale 값으로 검증되는 것을 방지한다.
  const handleNameBlur = (value: string) => {
    setTouched((prev) => ({ ...prev, name: true }));
    setNameError(validateName(value));
  };

  const handleStudentIdBlur = (value: string) => {
    setTouched((prev) => ({ ...prev, studentId: true }));
    setStudentIdError(validateStudentIdFor(memberType, value));
  };

  // 회원 유형·이름(학생이면 학번, 교직원이면 담당 학과까지)과 필수 동의 3개가 모두 채워지기 전에는 제출 버튼을 비활성(회색)으로 둔다.
  const isSubmitDisabled =
    !memberType ||
    !name ||
    (studentIdRequired && !studentId) ||
    (isStaff && !staffDepartment.trim()) ||
    !agreedAge ||
    !agreedPrivacy ||
    !agreedTerms ||
    isPending;

  // 온보딩 정보 저장. 성공 시 홈 이동은 useOnboarding이 처리하고, 여기서는 모달만 닫는다.
  const handleSubmit = () => {
    if (!memberType) return;
    // 앞뒤 공백이 그대로 서버에 저장되지 않도록 trim 후 검증·전송한다.
    const trimmedName = name.trim();

    // 제출 시점에 필드를 모두 검증하고, 하나라도 어긋나면 전송하지 않는다. (학생이 아니면 학번은 검증하지 않는다)
    const nextNameError = validateName(trimmedName);
    const nextStudentIdError = validateStudentIdFor(memberType, studentId);
    const nextStaffDepartmentError = validateStaffDepartmentFor(memberType, staffDepartment);
    setNameError(nextNameError);
    setStudentIdError(nextStudentIdError);
    setStaffDepartmentError(nextStaffDepartmentError);
    setTouched({ name: true, studentId: studentIdRequired, staffDepartment: isStaff });
    if (nextNameError || nextStudentIdError || nextStaffDepartmentError) return;

    submitOnboarding(
      {
        memberType,
        studentId: studentIdFor(memberType, studentId),
        name: trimmedName,
        staffDepartment: staffDepartmentFor(memberType, staffDepartment),
      },
      { onSuccess: () => closeModal() },
    );
  };

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-overlay p-4 lg:p-0">
      {/*
        PC는 px-60(좌우 240px)으로 폭을 만들지만 모바일에서는 그 여백이 화면보다 넓다.
        모바일에서는 셸과 같은 640px 상한을 두고, 동의 항목까지 길어지므로 모달 안에서 세로 스크롤한다.
      */}
      <div className="w-full max-w-160 max-h-[90dvh] overflow-y-auto lg:w-auto lg:max-w-none rounded-2xl bg-white py-8 lg:py-10 px-6 lg:px-60 flex flex-col items-center gap-5 text-coolgray-90">
        <div className="flex flex-col items-center gap-2 text-center">
          <h2 className="text-heading-4 lg:text-heading-2">동그리가 처음이신가요?</h2>
          <p className="text-body-s lg:text-body-l">서비스 이용에 필요한 기본 정보를 입력해주세요.</p>
        </div>
        <div className="w-full lg:w-auto flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-body-m">이름</span>
            <TextField
              placeholder="김동국"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              onBlur={(e) => handleNameBlur(e.target.value)}
              error={nameError}
            />
          </label>
          <MemberTypeRadioGroup name="onboarding-member-type" value={memberType} onChange={handleMemberTypeChange} />
          {/* 교직원은 학번이 없으므로 그 자리에 담당 학과를 받는다. */}
          {isStaff ? (
            <StaffDepartmentField
              value={staffDepartment}
              onChange={handleStaffDepartmentChange}
              onBlur={handleStaffDepartmentBlur}
              error={staffDepartmentError}
            />
          ) : (
            <label className="flex flex-col gap-1">
              <span className={`text-body-m ${studentIdRequired ? '' : 'text-coolgray-60'}`}>학번</span>
              <TextField
                placeholder={studentIdPlaceholder(memberType)}
                value={studentId}
                inputMode="numeric"
                disabled={!studentIdRequired}
                onChange={(e) => handleStudentIdChange(e.target.value)}
                onBlur={(e) => handleStudentIdBlur(e.target.value)}
                error={studentIdError}
              />
            </label>
          )}
        </div>

        <div className="flex flex-col gap-1 w-full px-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedAge}
              onChange={(e) => setAgreedAge(e.target.checked)}
              className="w-4 h-4 accent-primary-60"
            />
            <span className="text-body-m">[필수] 만 14세 이상</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedPrivacy}
              onChange={(e) => setAgreedPrivacy(e.target.checked)}
              className="w-4 h-4 accent-primary-60"
            />
            <span className="text-body-m">
              [필수] 개인정보 수집·이용 동의 (
              {/* 클릭이 체크박스 토글로 전파되지 않도록 막고, 개인정보 처리방침 문서를 새 탭으로 연다. */}
              <a
                href={PRIVACY_POLICY_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="underline"
              >
                자세히
              </a>
              )
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="w-4 h-4 accent-primary-60"
            />
            <span className="text-body-m">
              [필수] 서비스 이용약관 동의 (
              {/* 클릭이 체크박스 토글로 전파되지 않도록 막고, 약관 문서를 새 탭으로 연다. */}
              <a
                href={TERMS_OF_SERVICE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="underline"
              >
                자세히
              </a>
              )
            </span>
          </label>
        </div>
        <Button
          variant={isSubmitDisabled ? 'disabled' : 'primary'}
          className="w-full text-body-l py-3"
          onClick={handleSubmit}
          disabled={isSubmitDisabled}
        >
          동그리 시작하기
        </Button>
      </div>
    </div>
  );
}
