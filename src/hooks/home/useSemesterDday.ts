/** [새 홈] 종강 또는 개강까지 남은 날. 등록한 날짜가 모두 지났으면 null이다. */
import useClock from '@/hooks/home/useClock';
import { readHomeNow, splitHomeNow } from '@/utils/home/homeNow';
import { getSemesterDday } from '@/utils/home/semesterDday';

export default function useSemesterDday() {
  return getSemesterDday(splitHomeNow(useClock(readHomeNow)).date);
}
