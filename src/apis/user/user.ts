import axiosInstance from '@/apis/axiosInstance';
import type { TCommonResponse } from '@/types/common';
import type { TPatchProfileRequest } from '@/types/user/TPatchProfile';
import { normalizeUserInfo, type TRawUserInfo } from '@/utils/user/memberType';

// 로그인한 사용자 정보 조회
export const getUserInfo = async (options: { signal?: AbortSignal; passiveAuth?: boolean } = {}) => {
  const { data } = await axiosInstance.get<TCommonResponse<TRawUserInfo>>('/api/users/me', options);
  return normalizeUserInfo(data.result);
};

// 프로필 수정 (학번·이름·닉네임·외부인의 회원 유형 변경). 본인 인증 후 학번/이름 변경 시 409(USER409_3),
// 학번 중복 시 409(USER409_2), 바꿀 수 없는 회원 유형 변경 시 409.
export const patchProfile = async (body: TPatchProfileRequest) => {
  const { data } = await axiosInstance.patch<TCommonResponse<TRawUserInfo>>('/api/users/me', body);
  return normalizeUserInfo(data.result);
};

// 회원 탈퇴 (soft-delete).
export const deleteAccount = async () => {
  const { data } = await axiosInstance.delete<TCommonResponse<null>>('/api/users/me');
  return data;
};
