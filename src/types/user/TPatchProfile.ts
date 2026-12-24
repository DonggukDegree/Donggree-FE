import type { TGetUserInfoResponse, TSelectableMemberType } from '@/types/user/TGetUserInfo';

// PATCH /api/users/me 요청 바디. 본인 인증 후에는 학번/이름 변경 불가(서버 409 USER409_3).
// memberType은 외부인만 학생·교직원으로 바꿀 때 보내고, 유형을 유지하면 null이다.
// 학생(SUPER_ADMIN 포함)이 아니면 studentId는 null로 보낸다.
export type TPatchProfileRequest = {
  studentId: string | null;
  name: string;
  nickname: string;
  memberType: TSelectableMemberType | null;
  staffDepartment: string | null; // 외부인이 교직원으로 바꿀 때만 보낸다
};

// 응답 result는 GET /api/users/me와 동형이라 재사용한다.
export type TPatchProfileResponse = TGetUserInfoResponse;
