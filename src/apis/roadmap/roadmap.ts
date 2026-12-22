import axiosInstance from '@/apis/axiosInstance';
import type { TRoadmapPlan, TRoadmapResponse } from '@/types/roadmap/TRoadmap';

// 수강 로드맵 조회. 성적표 없음(404 GRADUATION404_1), 요건 없음(404 GRADUATION404_2) 가능.
export const getRoadmap = async () => {
  const { data } = await axiosInstance.get<TRoadmapResponse>('/api/roadmap');
  return data.result;
};

// 수강 계획 전체 저장. 새 판정 결과를 돌려준다. 값이 잘못되면 400(ROADMAP400_1).
export const putRoadmap = async (plan: TRoadmapPlan) => {
  const { data } = await axiosInstance.put<TRoadmapResponse>('/api/roadmap', plan);
  return data.result;
};
