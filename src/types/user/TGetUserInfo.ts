import type { TCommonResponse } from '@/types/common';

// 회원 유형. SUPER_ADMIN은 동국대 학생 기능과 관리자 기능을 모두 쓴다.
export type TMemberType = 'STUDENT' | 'STAFF' | 'EXTERNAL' | 'SUPER_ADMIN';
// 온보딩·프로필에서 회원이 직접 고를 수 있는 유형.
export type TSelectableMemberType = Exclude<TMemberType, 'SUPER_ADMIN'>;

// 학생이 고를 수 있는 프로필 캐릭터(BE user/ProfileCharacter.java)
export type TProfileCharacter =
  | 'SCHOOL'
  | 'PARTY'
  | 'MUSIC'
  | 'LOVE'
  | 'SALUTE'
  | 'PHOTO'
  | 'LAPTOP'
  | 'STUDY'
  | 'COFFEE'
  | 'GRADUATE'
  | 'JOBS'
  | 'LOUNGE';

// GET /api/users/me 응답
// 로그인만 완료하고 온보딩 전이면 onboarded=false이고 studentId, name, nickname 모두 null로 내려온다.
// 교직원·외부인은 온보딩을 마쳐도 studentId가 null이다.
export type TUserInfo = {
  studentId: string | null;
  name: string | null;
  nickname: string | null;
  identityVerified: boolean; // PDF 본인인증
  schoolEmailVerified: boolean; // 학교 이메일 인증. 학생은 둘 중 하나라도 완료하면 동글맵 쓰기 가능
  memberType: TMemberType;
  staffApproved: boolean; // 관리자가 승인한 교직원. 승인 전 교직원은 외부인과 같은 권한
  onboarded: boolean; // 온보딩 완료 여부. 학번 유무로 판단하지 않는다
  profileCharacter?: TProfileCharacter | null; // 고른 프로필 캐릭터. 고르지 않았으면 null
};

export type TGetUserInfoResponse = TCommonResponse<TUserInfo>;
