import axiosInstance from '@/apis/axiosInstance';
import type { TEscalatorId, TEscalatorsResponse } from '@/types/commute/TEscalator';

const ROOT = '/api/commute/escalators';

export const getEscalators = async () => {
  const { data } = await axiosInstance.get<TEscalatorsResponse>(ROOT);
  return data.result.escalators;
};

export const putEscalatorReport = async ({ id, stopped }: { id: TEscalatorId; stopped: boolean }) => {
  const { data } = await axiosInstance.put<TEscalatorsResponse>(`${ROOT}/${id}/report`, { stopped });
  return data.result.escalators;
};
