/** [학업] 리포트, 수강 로드맵, 학업 정보 전환 탭 (모바일). PC는 상단 메뉴와 리포트, 마이페이지에서 들어간다. */
import { Link, useLocation } from 'react-router-dom';

import { FEATURES } from '@/constants/features';
import { trackEvent } from '@/utils/analytics/analytics';

const TABS = [
  { name: '리포트', path: '/graduation', target: 'graduation' },
  ...(FEATURES.ROADMAP ? ([{ name: '로드맵', path: '/roadmap', target: 'roadmap' }] as const) : []),
  ...(FEATURES.REDESIGN
    ? ([{ name: '학업 정보', path: '/my-page/academic-records', target: 'academic_records' }] as const)
    : []),
] as const;

export default function StudyTabs() {
  const { pathname } = useLocation();
  if (!FEATURES.BOTTOM_BAR || TABS.length < 2) return null;
  return (
    <nav aria-label="학업 화면" className="mx-4 mt-4 flex rounded-[14px] bg-coolgray-10 p-1 max-lg:mr-20 lg:hidden">
      {TABS.map((tab) => {
        const isActive = pathname === tab.path;
        return (
          <Link
            key={tab.path}
            to={tab.path}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => trackEvent('nav_click', { nav_target: tab.target, nav_area: 'study_tabs' })}
            className={`flex min-h-10 flex-1 items-center justify-center rounded-[11px] text-[15px] font-medium ${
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
