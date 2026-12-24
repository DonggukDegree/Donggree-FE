import axiosInstance from '@/apis/axiosInstance';
import type { TCommonResponse } from '@/types/common';
import type { TProfileCharacter } from '@/types/user/TGetUserInfo';
import type { TPatchProfileRequest } from '@/types/user/TPatchProfile';
import { normalizeUserInfo, type TRawUserInfo } from '@/utils/user/memberType';

// 로그인한 사용자 정보 조회
export const getUserInfo = async (options: { signal?: AbortSignal; passiveAuth?: boolean } = {}) => {
  const { data } = await axiosInstance.get<TCommonResponse<TRawUserInfo>>('/api/users/me', options);
  return normalizeUserInfo(data.result);
};

// 프로필 수정 (학번·이름·닉네임·외부인의 회원 유형 변경). 본인 인증 후 학번/이름 변경 시 409(USER409_3),
// 바꿀 수 없는 회원 유형 변경 시 409.
export const patchProfile = async (body: TPatchProfileRequest) => {
  const { data } = await axiosInstance.patch<TCommonResponse<TRawUserInfo>>('/api/users/me', body);
  return normalizeUserInfo(data.result);
};

// 프로필 캐릭터 고르기. 학생이 아니면 403(USER403_2).
export const putProfileCharacter = async (character: TProfileCharacter) => {
  await axiosInstance.put<TCommonResponse<null>>('/api/users/me/profile-character', { character });
};

// 회원 탈퇴 (soft-delete).
export const deleteAccount = async () => {
  const { data } = await axiosInstance.delete<TCommonResponse<null>>('/api/users/me');
  return data;
};
