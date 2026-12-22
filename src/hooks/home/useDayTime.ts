/** [새 홈] 지금 시간대. 화면을 켜 둔 채 시간이 지나거나 다시 돌아오면 바뀐 시간대를 반영한다. */
import { useEffect, useState } from 'react';

import { DAY_TIMES, getDayTime } from '@/utils/home/homeCharacter';

const readDayTime = () => {
  // 개발 서버에서는 주소 뒤 ?time=night처럼 시간대를 골라 디자인을 확인한다.
  const preview = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('time') : null;
  return DAY_TIMES.find((time) => time === preview) ?? getDayTime(new Date().getHours());
};

export default function useDayTime() {
  const [time, setTime] = useState(readDayTime);
  useEffect(() => {
    const update = () => setTime(readDayTime());
    const timer = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return time;
}
