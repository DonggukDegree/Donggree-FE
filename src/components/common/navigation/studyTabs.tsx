/** [학업] 리포트와 수강 로드맵 전환 탭 (모바일). PC는 상단 메뉴에 두 화면이 모두 있어 두지 않는다. */
import { Link, useLocation } from 'react-router-dom';

import { FEATURES } from '@/constants/features';
import { trackEvent } from '@/utils/analytics/analytics';

const TABS = [
  { name: '리포트', path: '/graduation', target: 'graduation' },
  { name: '로드맵', path: '/roadmap', target: 'roadmap' },
] as const;

export default function StudyTabs() {
  const { pathname } = useLocation();
  if (!FEATURES.BOTTOM_BAR || !FEATURES.ROADMAP) return null;
  return (
    <nav aria-label="학업 화면" className="mx-4 mt-4 flex rounded-[22px] bg-coolgray-10 p-1 max-lg:mr-20 lg:hidden">
      {TABS.map((tab) => {
        const isActive = pathname === tab.path;
        return (
          <Link
            key={tab.path}
            to={tab.path}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => trackEvent('nav_click', { nav_target: tab.target, nav_area: 'study_tabs' })}
            className={`flex min-h-10 flex-1 items-center justify-center rounded-[18px] text-[15px] font-semibold ${
              isActive ? 'bg-white text-primary-90 shadow-sm' : 'text-coolgray-60'
            }`}
          >
            {tab.name}
          </Link>
        );
      })}
    </nav>
  );
}
