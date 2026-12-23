/** [새 홈] 시각에서 읽은 값. 화면을 켜 둔 채 시간이 지나거나 다시 돌아오면 바뀐 값을 반영한다. */
import { useEffect, useState } from 'react';

export default function useClock<T extends string>(read: () => T) {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const update = () => setValue(read());
    const timer = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [read]);
  return value;
}
