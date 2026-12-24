import axiosInstance from '@/apis/axiosInstance';
import type { TDepartmentChoice } from '@/types/department';
import type {
  TRoadmapDepartmentsResponse,
  TRoadmapPlan,
  TRoadmapRecommendationsResponse,
  TRoadmapResponse,
} from '@/types/roadmap/TRoadmap';

// 수강 로드맵 조회. 성적표 없음(404 GRADUATION404_1), 요건 없음(404 GRADUATION404_2),
// 신입생이 학과를 아직 고르지 않음(404 ROADMAP404_1) 가능.
export const getRoadmap = async () => {
  const { data } = await axiosInstance.get<TRoadmapResponse>('/api/roadmap');
  return data.result;
};

// 수강 계획 전체 저장. 새 판정 결과를 돌려준다. 값이 잘못되면 400(ROADMAP400_1).
export const putRoadmap = async (plan: TRoadmapPlan) => {
  const { data } = await axiosInstance.put<TRoadmapResponse>('/api/roadmap', plan);
  return data.result;
};

// 신입생이 고를 수 있는 학과 조회. 신입생이 아니면 409(ROADMAP409_1).
export const getRoadmapDepartments = async () => {
  const { data } = await axiosInstance.get<TRoadmapDepartmentsResponse>('/api/roadmap/departments');
  return data.result;
};

// 신입생의 학과와 과정 선택. 다른 학과나 과정으로 바꾸면 담은 과목을 모두 비운 로드맵을 돌려준다.
export const putRoadmapDepartment = async (choice: TDepartmentChoice) => {
  const { data } = await axiosInstance.put<TRoadmapResponse>('/api/roadmap/department', choice);
  return data.result;
};

// 같은 학과 학생들이 학기별로 많이 들은 과목 조회. 이미 이수한 과목은 빠져서 온다.
export const getRoadmapRecommendations = async () => {
  const { data } = await axiosInstance.get<TRoadmapRecommendationsResponse>('/api/roadmap/recommendations');
  return data.result;
};
