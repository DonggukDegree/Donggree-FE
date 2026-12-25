/** [홈 > 올해의 어워즈] 사진 편집 페이지 진입 */
import { Link } from 'react-router-dom';

import { trackEvent } from '@/utils/analytics/analytics';

export default function AwardsBanner() {
  return (
    <Link
      to="/awards"
      onClick={() => trackEvent('awards_banner_click')}
      className="flex items-center justify-center gap-3 bg-linear-to-r from-[#33050e] via-[#701328] to-[#33050e] px-3 py-3 text-sm font-semibold text-[#fff4d9]"
    >
      <span className="font-serif italic text-[#ffdc98]">✦ 2026</span> 올해의 어워즈 만들기{' '}
      <span aria-hidden="true">→</span>
    </Link>
  );
}
