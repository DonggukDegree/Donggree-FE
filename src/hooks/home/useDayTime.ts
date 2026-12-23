/** [새 홈] 지금 시간대 */
import useClock from '@/hooks/home/useClock';
import { DAY_TIMES, getDayTime } from '@/utils/home/homeCharacter';
import { readHomeNow, splitHomeNow } from '@/utils/home/homeNow';

const readDayTime = () => {
  // 개발 서버에서는 주소 뒤 ?time=night처럼 시간대를 골라 디자인을 확인한다.
  const preview = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('time') : null;
  return DAY_TIMES.find((time) => time === preview) ?? getDayTime(splitHomeNow(readHomeNow()).hour);
};

export default function useDayTime() {
  return useClock(readDayTime);
}
