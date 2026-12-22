import axiosInstance from '@/apis/axiosInstance';
import type { TRoadmapPlan, TRoadmapRecommendationsResponse, TRoadmapResponse } from '@/types/roadmap/TRoadmap';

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

// 같은 학과 학생들이 학기별로 많이 들은 과목 조회. 이미 이수한 과목은 빠져서 온다.
export const getRoadmapRecommendations = async () => {
  const { data } = await axiosInstance.get<TRoadmapRecommendationsResponse>('/api/roadmap/recommendations');
  return data.result;
};
