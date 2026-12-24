/** [새 홈] 종강 또는 개강까지 남은 날. 등록한 날짜가 모두 지났으면 null이다. */
import useClock from '@/hooks/home/useClock';
import { getSemesterDday, toDateKey } from '@/utils/home/semesterDday';

const readToday = () => {
  // 개발 서버에서는 주소 뒤 ?date=2026-12-01처럼 날짜를 골라 확인한다.
  const preview = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('date') : null;
  return preview ?? toDateKey(new Date());
};

export default function useSemesterDday() {
  return getSemesterDday(useClock(readToday));
}
