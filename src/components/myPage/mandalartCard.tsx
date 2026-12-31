// [마이페이지] 저장한 만다라트가 있을 때만 달성률을 보여 준다.
import { Link } from 'react-router-dom';

import Progress from '@/components/mandalart/progress';
import useMandalart from '@/hooks/mandalart/useMandalart';
import { useAuthStore } from '@/stores/authStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { getMemberIdFromAccessToken } from '@/utils/auth/authRole';

export default function MandalartCard({ className }: { className: string }) {
  const memberId = useAuthStore((s) => getMemberIdFromAccessToken(s.accessToken));
  const { query } = useMandalart(memberId);
  return (
    <Link
      className={className + ' block text-coolgray-90 hover:brightness-97'}
      to="/my-page/mandalart"
      onClick={() => trackEvent('nav_click', { nav_target: 'mandalart', nav_area: 'my_page' })}
    >
      <div className="flex items-center justify-between gap-2 text-body-m font-medium">
        <span>나의 2027 만다라트</span>
        <span aria-hidden="true" className="text-coolgray-60">
          ›
        </span>
      </div>
      {query.data && <Progress plan={query.data} />}
    </Link>
  );
}
