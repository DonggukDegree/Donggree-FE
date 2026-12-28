/**
 * [마이페이지 > 프로필 관리] 페이지 (/my-page/profile)
 * 회원 유형·학번·이름·닉네임을 수정하고 회원 탈퇴를 진행하는 화면.
 * 본인 인증(성적표 PDF의 학번·이름 일치)이 끝난 회원은 학번과 이름이 잠겨 닉네임만 바꿀 수 있다.
 * 회원 유형은 외부인만 학생(학번 필수)·교직원(관리자 승인 대기)으로 바꿀 수 있고, 학생·교직원은 잠겨 있다.
 * 학번은 학생(SUPER_ADMIN 포함)만 입력한다. 외부인이 교직원을 고르면 담당 학과를 함께 입력한다.
 *
 * 폼 상태 메모:
 * 조회가 끝난 뒤에만 ProfileUserForm을 마운트하므로 서버 값을 useState 초기값으로 바로 쓸 수 있고,
 * effect로 폼을 다시 채울 필요가 없다. 저장 후 서버 값이 실제로 바뀌면 key가 달라져 폼이 새로 채워진다.
 */
import { useState } from 'react';
import { toast } from 'sonner';

import User from '@/assets/icons/user.svg?react';
import Warning from '@/assets/icons/warning.svg?react';
import ProfileImage from '@/assets/profile/profileImage.svg?react';
import Chip from '@/components/common/feedback/chip';
import Loading from '@/components/common/feedback/loading';
import Button from '@/components/common/inputs/button';
import TextField from '@/components/common/inputs/textField';
import MemberAvatar from '@/components/common/memberAvatar';
import PageIcon from '@/components/common/pageIcon';
import ProfileVerification from '@/components/myPage/profileVerification';
import SocialAccounts from '@/components/myPage/socialAccounts';
import MemberTypeRadioGroup from '@/components/onboarding/memberTypeRadioGroup';
import StaffDepartmentField from '@/components/onboarding/staffDepartmentField';
import { FEATURES } from '@/constants/features';
import { READY_MESSAGE } from '@/constants/links';
import useInView from '@/hooks/useInView';
import useDeleteAccount from '@/hooks/user/useDeleteAccount';
import useGrowthStage from '@/hooks/user/useGrowthStage';
import useUpdateProfile from '@/hooks/user/useUpdateProfile';
import useUserInfo from '@/hooks/user/useUserInfo';
import NotFound from '@/pages/exception/notFound';
import { useModalStore } from '@/stores/modalStore';
import type { TSelectableMemberType, TUserInfo } from '@/types/user/TGetUserInfo';
import {
  canChangeMemberType,
  isStudentMember,
  requiresStudentId,
  staffDepartmentFor,
  studentIdFor,
  toSelectableMemberType,
  validateStaffDepartmentFor,
  validateStudentIdFor,
} from '@/utils/user/memberType';
import { validateName, validateNickname } from '@/utils/validators';

export default function Profile() {
  const [ref, isInView] = useInView();
  const { openAlert } = useModalStore();
  const { data, isPending, isError } = useUserInfo();
  const { mutate: deleteAccount } = useDeleteAccount();

  const handleOpenModal = () => {
    openAlert({
      icon: Warning,
      title: '정말 탈퇴하시겠습니까?',
      subtitle: '회원 탈퇴 시 모든 정보가 폐기되어 되돌릴 수 없습니다.',
      description: '회원 탈퇴는 신중하게 해주세요.\n다른 문제가 있다면 고객지원에 문의해주세요.',
      buttonText: '탈퇴하기',
      buttonVariant: 'alert',
      onConfirm: () => deleteAccount(),
    });
  };

  // 사용자 정보 조회 상태 처리
  if (isPending) {
    return <Loading />;
  }
  if (isError || !data) {
    return <NotFound />;
  }

  return (
    <div
      ref={ref}
      className={`page-body flex flex-col items-center justify-center gap-8 lg:gap-12 p-6 lg:p-20 ${isInView ? 'animate-fade-in-up' : 'opacity-0'}`}
    >
      <div className="page-heading flex flex-col items-center gap-8 lg:gap-12">
        <User className="w-10 h-10 lg:w-20 lg:h-20 shrink-0" />
        <p className="page-title text-heading-4 lg:text-heading-2 text-coolgray-90">
          <PageIcon name="profile" />
          프로필 관리
        </p>
      </div>

      {/*
        key에 서버 값을 담아, 저장 후 재조회로 값이 실제로 달라졌을 때만 폼을 새로 마운트한다.
        (값이 그대로면 리마운트가 없으므로 입력 중 백그라운드 재조회에 폼이 초기화되지 않는다)
      */}
      <ProfileUserForm
        key={`${data.memberType}|${data.staffApproved}|${data.studentId}|${data.name}|${data.nickname}`}
        user={data}
        onDeleteAccount={handleOpenModal}
      />
    </div>
  );
}

interface IProfileUserFormProps {
  user: TUserInfo;
  onDeleteAccount: () => void;
}

/**
 * 프로필 본문 (프로필 이미지 + 회원 유형·학번·이름·닉네임 입력 + 하단 버튼)
 * 마운트 시점에 이미 서버 값이 있으므로 그것을 useState 초기값으로 쓴다.
 * 검증은 blur를 겪은 칸부터 실시간으로 보여 주고, 제출 시 한 번 더 전체를 검사한다.
 */
function ProfileUserForm({ user, onDeleteAccount }: IProfileUserFormProps) {
  const { mutate: updateProfile, isPending: isUpdating } = useUpdateProfile();

  const [name, setName] = useState(user.name ?? '');
  const [nickname, setNickname] = useState(user.nickname ?? '');
  const [studentId, setStudentId] = useState(user.studentId ?? '');
  // 외부인만 바꿀 수 있다. 나머지 회원은 현재 유형을 잠긴 채로 보여준다.
  const memberTypeChangeable = canChangeMemberType(user);
  const [selectedType, setSelectedType] = useState<TSelectableMemberType>(toSelectableMemberType(user.memberType));
  // 학번 필요 여부는 외부인이 고른 유형, 그 밖에는 현재 유형 기준이다.
  const effectiveType = memberTypeChangeable ? selectedType : user.memberType;
  const studentIdRequired = requiresStudentId(effectiveType);
  // 담당 학과는 외부인이 교직원으로 바꾸는 순간에만 받는다. 그 밖에는 null로 두어 검증과 전송을 건너뛴다.
  const changedType = memberTypeChangeable && selectedType !== user.memberType ? selectedType : null;
  const [staffDepartment, setStaffDepartment] = useState('');
  const hasUnsavedChanges =
    changedType !== null ||
    name !== (user.name ?? '') ||
    nickname !== (user.nickname ?? '') ||
    studentId !== (user.studentId ?? '');

  const [nameError, setNameError] = useState('');
  const [nicknameError, setNicknameError] = useState('');
  const [studentIdError, setStudentIdError] = useState('');
  const [staffDepartmentError, setStaffDepartmentError] = useState('');
  // 한 번도 건드리지 않은 칸에까지 에러를 띄우지 않기 위해, blur를 겪은 칸만 실시간 검증한다.
  const [touched, setTouched] = useState({ name: false, nickname: false, studentId: false, staffDepartment: false });

  // 본인 인증 완료 시 이름·학번은 잠금(수정 불가).
  const identityVerified = user.identityVerified ?? false;

  const handleNameChange = (value: string) => {
    setName(value);
    if (touched.name) setNameError(validateName(value));
  };
  const handleNicknameChange = (value: string) => {
    setNickname(value);
    if (touched.nickname) setNicknameError(validateNickname(value));
  };
  const handleStudentIdChange = (value: string) => {
    setStudentId(value);
    if (touched.studentId) setStudentIdError(validateStudentIdFor(effectiveType, value));
  };
  const handleStaffDepartmentChange = (value: string) => {
    setStaffDepartment(value);
    if (touched.staffDepartment) setStaffDepartmentError(validateStaffDepartmentFor(changedType, value));
  };
  const handleStaffDepartmentBlur = (value: string) => {
    setTouched((prev) => ({ ...prev, staffDepartment: true }));
    setStaffDepartmentError(validateStaffDepartmentFor(changedType, value));
  };
  // 외부인의 유형 선택: 학생이 아니면 학번 칸을 비우고 검증 상태를 초기화한다.
  const handleMemberTypeChange = (next: TSelectableMemberType) => {
    setSelectedType(next);
    if (requiresStudentId(next)) return;
    setStudentId('');
    setStudentIdError('');
    setTouched((prev) => ({ ...prev, studentId: false }));
  };

  // 포커스가 빠지면 검증을 시작한다. (state가 아직 갱신 전일 수 있어 이벤트 값을 직접 쓴다)
  const handleNameBlur = (value: string) => {
    setTouched((prev) => ({ ...prev, name: true }));
    setNameError(validateName(value));
  };
  const handleNicknameBlur = (value: string) => {
    setTouched((prev) => ({ ...prev, nickname: true }));
    setNicknameError(validateNickname(value));
  };
  const handleStudentIdBlur = (value: string) => {
    setTouched((prev) => ({ ...prev, studentId: true }));
    setStudentIdError(validateStudentIdFor(effectiveType, value));
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const trimmedNickname = nickname.trim();

    // 본인 인증 시 이름·학번은 잠겨 서버 값 그대로 전송되므로 닉네임만 검증한다. 학생이 아니면 학번은 검증하지 않는다.
    const nextNameError = identityVerified ? '' : validateName(trimmedName);
    const nextStudentIdError = identityVerified ? '' : validateStudentIdFor(effectiveType, studentId);
    const nextNicknameError = validateNickname(trimmedNickname);
    const nextStaffDepartmentError = validateStaffDepartmentFor(changedType, staffDepartment);
    setNameError(nextNameError);
    setStudentIdError(nextStudentIdError);
    setNicknameError(nextNicknameError);
    setStaffDepartmentError(nextStaffDepartmentError);
    setTouched({ name: true, nickname: true, studentId: true, staffDepartment: true });
    if (nextNameError || nextStudentIdError || nextNicknameError || nextStaffDepartmentError) return;

    updateProfile({
      studentId: studentIdFor(effectiveType, studentId),
      name: trimmedName,
      nickname: trimmedNickname,
      // 유형은 외부인이 다른 유형을 골랐을 때만 보낸다. null이면 서버가 현재 유형을 유지한다.
      memberType: changedType,
      staffDepartment: staffDepartmentFor(changedType, staffDepartment),
    });
  };

  return (
    <>
      {/* 프로필 이미지와 입력 폼은 모바일에서 좌우로 나눌 폭이 없어 세로로 쌓는다. */}
      <div className="surface flex flex-col lg:flex-row w-full items-center justify-center gap-8 redesign:max-lg:gap-0 redesign:py-4 lg:gap-15">
        <div className="flex flex-1 max-lg:justify-center lg:justify-end p-4">
          <div className="flex flex-col items-center gap-6">
            {FEATURES.REDESIGN ? (
              <MyAvatar />
            ) : (
              <>
                <ProfileImage className="h-15 w-15 lg:h-30 lg:w-30 shrink-0" />
                {/* 프로필 사진 변경: 업로드 API 미구현이라 준비 중 안내만 한다. 새 디자인에서는 없앤다. */}
                <Button
                  variant="outlined"
                  className="w-30 max-w-full whitespace-nowrap"
                  onClick={() => toast(READY_MESSAGE)}
                >
                  이미지 업로드
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="w-full lg:w-auto flex flex-1 flex-col items-center lg:items-start gap-6 p-4">
          {/* 모바일에서는 인증 상태와 입력창 묶음을 중앙에 배치한다. */}
          {/* PDF·학교 이메일 인증은 학생 전용이라 교직원·외부인에게는 회원 유형 상태만 보여준다. */}
          {isStudentMember(user) ? (
            <ProfileVerification identityVerified={identityVerified} />
          ) : (
            <MemberTypeStatus user={user} />
          )}

          <div className="w-full max-w-80 lg:w-auto flex flex-col items-start gap-1 text-coolgray-90">
            <MemberTypeRadioGroup
              name="profile-member-type"
              value={memberTypeChangeable ? selectedType : toSelectableMemberType(user.memberType)}
              onChange={handleMemberTypeChange}
              disabled={!memberTypeChangeable}
            />
            {memberTypeChangeable && (
              <p className="break-keep text-body-xs text-coolgray-60 redesign:text-coolgray-90">
                외부인은 동국대 학생 또는 교직원으로 바꿀 수 있어요. 바꾼 뒤에는 되돌릴 수 없어요.
              </p>
            )}
          </div>

          <div className="w-full max-w-80 lg:w-auto flex flex-col items-start gap-1">
            <p className={`text-body-m ${studentIdRequired ? 'text-coolgray-90' : 'text-coolgray-60'}`}>학번</p>
            <TextField
              placeholder={studentIdRequired ? '학번을 입력해주세요' : '동국대 학생만 입력해요'}
              value={studentId}
              inputMode="numeric"
              disabled={identityVerified || !studentIdRequired}
              onChange={(event) => handleStudentIdChange(event.target.value)}
              onBlur={(event) => handleStudentIdBlur(event.target.value)}
              error={studentIdError}
            />
          </div>

          {changedType === 'STAFF' && (
            <div className="w-full max-w-80 lg:w-auto">
              <StaffDepartmentField
                value={staffDepartment}
                onChange={handleStaffDepartmentChange}
                onBlur={handleStaffDepartmentBlur}
                error={staffDepartmentError}
              />
            </div>
          )}

          <div className="w-full max-w-80 lg:w-auto flex flex-col items-start gap-1">
            <p className="text-body-m text-coolgray-90">이름</p>
            <TextField
              placeholder="이름을 입력해주세요"
              value={name}
              disabled={identityVerified}
              onChange={(event) => handleNameChange(event.target.value)}
              onBlur={(event) => handleNameBlur(event.target.value)}
              error={nameError}
            />
          </div>

          <div className="w-full max-w-80 lg:w-auto flex flex-col items-start gap-1">
            <p className="text-body-m text-coolgray-90">닉네임</p>
            <TextField
              placeholder="닉네임을 입력해주세요"
              value={nickname}
              onChange={(event) => handleNicknameChange(event.target.value)}
              onBlur={(event) => handleNicknameBlur(event.target.value)}
              error={nicknameError}
            />
          </div>

          {FEATURES.SOCIAL_LOGIN && <SocialAccounts hasUnsavedChanges={hasUnsavedChanges} />}
        </div>
      </div>

      {/* 하단 버튼 행: 수정하기 / 탈퇴하기 (탈퇴 확인 모달은 페이지가 연다) */}
      {/* 좁은 화면에서 두 버튼이 한 줄에 안 들어가면 줄바꿈한다. (PC는 항상 한 줄이라 변화 없음) */}
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button className="w-40 max-w-full" onClick={handleSubmit} disabled={isUpdating}>
          수정하기
        </Button>
        <Button variant="alert" className="w-40 max-w-full" onClick={onDeleteAccount}>
          탈퇴하기
        </Button>
      </div>
    </>
  );
}

// 내 성장 단계 프로필 이미지. 사진을 올리지 않고 이수 학기에 따라 바뀐다.
function MyAvatar() {
  return <MemberAvatar stage={useGrowthStage()} className="h-24 w-24 lg:h-40 lg:w-40" />;
}

// 교직원·외부인의 회원 유형 상태. 교직원은 관리자 승인 여부를 함께 보여준다.
function MemberTypeStatus({ user }: { user: TUserInfo }) {
  if (user.memberType === 'STAFF') {
    return user.staffApproved ? (
      <Chip variant="verified" label="교직원 인증 완료" />
    ) : (
      <div className="flex max-w-80 flex-col items-center gap-2 lg:items-start">
        <Chip variant="unsatisfied" label="교직원 승인 대기" />
        <p className="break-keep text-body-xs text-coolgray-60 redesign:text-coolgray-90 max-lg:text-center">
          관리자 승인 후 교직원 자격으로 이용할 수 있어요. 고객지원에 문의해주세요.
        </p>
      </div>
    );
  }
  return <Chip variant="selected" label="외부인 회원" />;
}
