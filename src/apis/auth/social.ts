/** [계정 관리] 외부 계정의 식별값은 서버 세션에서만 확인한다. */
import { requestAccessToken } from '@/apis/auth/refreshAccessToken';
import axiosInstance from '@/apis/axiosInstance';
import { useAuthStore } from '@/stores/authStore';
import type { TPostOnboardingRequest } from '@/types/auth/TPostOnboarding';
import type { TProvider, TSocialChange, TSocialFlow } from '@/types/auth/TSocialAccount';
import type { TCommonResponse } from '@/types/common';

const versionHeader = (version: string) => ({ headers: { 'X-Social-Version': version } });
export const fetchSocialAccounts = async () =>
  (await axiosInstance.get<TCommonResponse<TProvider[]>>('/api/users/me/social-accounts')).data.result;
export const fetchSocialFlow = async () =>
  (await axiosInstance.get<TCommonResponse<TSocialFlow>>('/auth/social/status')).data.result;
export const startSocialChange = async (body: TSocialChange) =>
  axiosInstance.post('/api/users/me/social-accounts/start', body);
export const linkExisting = async (body: { verifyWith: TProvider; version: string }) =>
  axiosInstance.post('/auth/social/link', body);
export const cancelFlow = async (version: string) =>
  axiosInstance.post('/auth/social/cancel', {}, versionHeader(version));
export const confirmFlow = async (flow: TSocialFlow) => {
  if (flow.management) useAuthStore.getState().setAccessToken(await requestAccessToken());
  return axiosInstance.post('/auth/social/confirm', {}, versionHeader(flow.version));
};
export const finishSignup = async (version: string, body: TPostOnboardingRequest, createSeparate = false) => {
  const { data } = await axiosInstance.post<TCommonResponse<null>>('/auth/social/signup', body, {
    ...versionHeader(version),
    params: createSeparate ? { createSeparate: true } : undefined,
  });
  return data;
};
