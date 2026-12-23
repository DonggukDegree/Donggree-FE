/** [새 홈] 지금 날짜와 시각. 개발 서버에서는 주소 뒤 ?now=2027-02-10T09 또는 ?date=2027-02-10으로 골라 확인한다. */
import { toDateKey } from '@/utils/home/semesterDday';

/** YYYY-MM-DDTHH */
export const readHomeNow = () => {
  const now = new Date();
  const current = `${toDateKey(now)}T${String(now.getHours()).padStart(2, '0')}`;
  if (!import.meta.env.DEV) return current;
  const params = new URLSearchParams(window.location.search);
  const date = params.get('date');
  return params.get('now')?.slice(0, 13) ?? (date ? `${date}${current.slice(10)}` : current);
};

export const splitHomeNow = (now: string) => ({ date: now.slice(0, 10), hour: Number(now.slice(11, 13)) });
