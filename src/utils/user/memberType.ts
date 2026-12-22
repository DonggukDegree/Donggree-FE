/** [회원 유형] 학생 기능·교직원 승인·온보딩 완료 판정과 분석용 유형 분류 */
import { STUDENT_ONLY_ERROR_CODE, STUDENT_ONLY_MESSAGE } from '@/constants/memberType';
import type { TMemberType, TSelectableMemberType, TUserInfo } from '@/types/user/TGetUserInfo';
import type { TAnalyticsMemberType } from '@/utils/analytics/analytics';
import { getErrorCode, getErrorMessage, getErrorStatus } from '@/utils/error';
import { validateStaffDepartment, validateStudentId } from '@/utils/validators';

type TMemberTypeUser = Pick<TUserInfo, 'memberType' | 'staffApproved'>;

// 학번이 필요한 유형. SUPER_ADMIN은 학생 기능을 모두 쓰므로 학생과 같이 학번을 유지한다.
export const requiresStudentId = (memberType: TMemberType | null) =>
  memberType === 'STUDENT' || memberType === 'SUPER_ADMIN';

// 학번 검증. 학생이 아니면 학번 칸이 비활성이라 검증하지 않는다.
export const validateStudentIdFor = (memberType: TMemberType | null, value: string) =>
  requiresStudentId(memberType) ? validateStudentId(value) : '';

// 서버로 보낼 학번. 학생이 아니면 입력값과 관계없이 null로 보낸다.
export const studentIdFor = (memberType: TMemberType | null, value: string) =>
  requiresStudentId(memberType) ? value.trim() : null;

// 담당 학과 검증. 교직원이 아니면 입력칸이 없어 검증하지 않는다.
export const validateStaffDepartmentFor = (memberType: TMemberType | null, value: string) =>
  memberType === 'STAFF' ? validateStaffDepartment(value) : '';

// 서버로 보낼 담당 학과. 교직원이 아니면 입력하다 만 값이 있어도 null로 보낸다.
export const staffDepartmentFor = (memberType: TMemberType | null, value: string) =>
  memberType === 'STAFF' ? value.trim() : null;

// 졸업 판정·성적표 업로드·학업정보관리·학교 이메일 인증을 쓸 수 있는 회원.
export const isStudentMember = (user: Pick<TUserInfo, 'memberType'> | null | undefined) =>
  requiresStudentId(user?.memberType ?? null);

// 관리자가 승인한 교직원. 승인 전 교직원은 외부인과 같은 권한이다.
export const isApprovedStaff = (user: TMemberTypeUser | null | undefined) =>
  user?.memberType === 'STAFF' && user.staffApproved;

// 회원 유형은 외부인만 프로필에서 학생·교직원으로 바꿀 수 있다. 학생·교직원(승인 대기 포함)은 고정이다.
export const canChangeMemberType = (user: Pick<TUserInfo, 'memberType'>) => user.memberType === 'EXTERNAL';

// 라디오에 보여 줄 유형. SUPER_ADMIN은 학생으로 표시한다.
export const toSelectableMemberType = (memberType: TMemberType): TSelectableMemberType =>
  memberType === 'SUPER_ADMIN' ? 'STUDENT' : memberType;

// BE가 학생 외 회원의 학생 전용 API 호출에 돌려주는 403(USER403_2). 코드로 구분하고, 코드가 없을 때는
// 끝 마침표를 뗀 안내 문구로 비교한다(화면 문구는 마침표 없음, BE 메시지는 마침표 있음).
export const isStudentOnlyError = (error: unknown) => {
  if (getErrorStatus(error) !== 403) return false;
  if (getErrorCode(error) === STUDENT_ONLY_ERROR_CODE) return true;
  return getErrorMessage(error)?.trim().replace(/\.$/, '') === STUDENT_ONLY_MESSAGE;
};

// GA member_type 사용자 속성. 학생은 학생 인증 여부로, 교직원은 승인 여부로 나눈다.
export const analyticsMemberType = (
  user: Pick<TUserInfo, 'memberType' | 'staffApproved' | 'onboarded' | 'identityVerified' | 'schoolEmailVerified'>,
): TAnalyticsMemberType => {
  if (!user.onboarded) return 'member';
  if (user.memberType === 'EXTERNAL') return 'external';
  if (user.memberType === 'STAFF') return user.staffApproved ? 'staff' : 'staff_pending';
  return user.identityVerified || user.schoolEmailVerified ? 'student' : 'member';
};

// 온보딩 완료 이벤트의 유형 값. 회원이 고른 유형만 소문자 코드로 보낸다.
export const onboardingMemberTypeParam = (memberType: TSelectableMemberType) =>
  ({ STUDENT: 'student', STAFF: 'staff', EXTERNAL: 'external' })[memberType];

// 회원 유형 필드가 없는 이전 BE 응답(배포 순서가 어긋난 과도기)은 기존 회원 = 학번 있는 학생 온보딩 완료로 본다.
// 새 BE 응답은 그대로 통과시킨다.
export type TRawUserInfo = Omit<TUserInfo, 'memberType' | 'staffApproved' | 'onboarded'> &
  Partial<Pick<TUserInfo, 'memberType' | 'staffApproved' | 'onboarded'>>;

export const normalizeUserInfo = (user: TRawUserInfo): TUserInfo => ({
  ...user,
  memberType: user.memberType ?? 'STUDENT',
  staffApproved: user.staffApproved ?? false,
  onboarded: user.onboarded ?? user.studentId !== null,
});
