import axiosInstance from '@/apis/axiosInstance';
import type { TCampusTodayResponse } from '@/types/campus/TCampus';

export const getCampusToday = async () => {
  const { data } = await axiosInstance.get<TCampusTodayResponse>('/api/campus/today');
  return data.result;
};
