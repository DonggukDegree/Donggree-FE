/** [새 홈] 오늘의 날씨, 열람실 빈자리, 학식, 학사일정. 열람실 자리가 바뀌므로 다시 돌아오면 새로 받는다. */
import { getCampusToday } from '@/apis/campus/campus';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreQuery } from '@/hooks/customQuery';

export default function useCampusToday() {
  return useCoreQuery(QUERY_KEYS.GET_CAMPUS_TODAY, getCampusToday, { staleTime: 60_000, refetchOnWindowFocus: true });
}
