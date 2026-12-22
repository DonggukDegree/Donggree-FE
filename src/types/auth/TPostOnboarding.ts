import type { TSelectableMemberType } from '@/types/user/TGetUserInfo';

// POST /api/users/me/onboarding
// 학생이면 학번 필수, 교직원·외부인이면 학번은 null로 보낸다.
export type TPostOnboardingRequest = {
  memberType: TSelectableMemberType;
  studentId: string | null;
  name: string;
  staffDepartment: string | null; // 교직원이 적은 담당 학과(100자 이하). 교직원이 아니면 null
};
