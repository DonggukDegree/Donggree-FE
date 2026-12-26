/** [만다라트] 인증 회원 본인의 2027년 계획 한 장 */
import axiosInstance from '@/apis/axiosInstance';
import type { TCommonResponse } from '@/types/common';
import type { TSavedPlan, TSaveRequest } from '@/types/mandalart/TMandalart';

const path = '/api/mandalart/2027';
export async function getMandalart(signal: AbortSignal) {
  const { data } = await axiosInstance.get<TCommonResponse<TSavedPlan | null>>(path, { signal });
  return data.result;
}
export async function saveMandalart(request: TSaveRequest) {
  const { data } = await axiosInstance.put<TCommonResponse<TSavedPlan>>(path, request);
  return data.result;
}
