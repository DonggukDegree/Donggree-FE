import { getRoadmapDepartments } from '@/apis/roadmap/roadmap';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreQuery } from '@/hooks/customQuery';

// 신입생이 고를 수 있는 학과 조회 훅. 해당 학번의 졸업 요건이 아직 없으면 빈 목록이다.
export default function useRoadmapDepartments() {
  // 재방문 시 이전의 빈 목록을 잠시 노출해 준비 중 방문으로 잘못 세지 않는다.
  return useCoreQuery(QUERY_KEYS.GET_ROADMAP_DEPARTMENTS, getRoadmapDepartments, { gcTime: 0 });
}
