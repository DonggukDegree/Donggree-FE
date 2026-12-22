import { getRoadmapRecommendations } from '@/apis/roadmap/roadmap';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreQuery } from '@/hooks/customQuery';

// 학기별 추천 과목 조회 훅. 성적표를 바꾸면 리포트와 함께 다시 받는다.
export default function useRoadmapRecommendations() {
  return useCoreQuery(QUERY_KEYS.GET_ROADMAP_RECOMMENDATIONS, getRoadmapRecommendations);
}
