/**
 * [학업] 학교 사이트 바로가기와 리포트, 수강 로드맵, 학업 정보 전환 탭 (모바일)
 * 탭을 누르거나 화면을 옆으로 밀면 두 화면이 함께 밀린다(View Transitions). 지원하지 않는 브라우저에서는 바로 바뀐다.
 * 탭이 화면마다 다시 만들어지지 않도록 레이아웃에서 한 번만 그린다. PC는 상단 메뉴와 마이페이지에서 들어가 탭이 없다.
 */
import '@/components/common/navigation/studyPager.css';

import { type ReactNode, type TouchEvent, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import StudyShortcuts from '@/components/common/navigation/studyShortcuts';
import { STUDY_TABS } from '@/constants/studyTabs';
import { trackEvent } from '@/utils/analytics/analytics';
import { getSwipeStep } from '@/utils/nav/studySwipe';

/** 가로로 넘기는 목록이나 입력칸에서 시작한 손짓은 탭 전환으로 보지 않는다. */
const isSwipeBlocked = (target: Element, root: Element) => {
  if (target.closest('input, textarea, select')) return true;
  for (let element: Element | null = target; element && element !== root; element = element.parentElement) {
    if (element.scrollWidth > element.clientWidth && /auto|scroll/.test(getComputedStyle(element).overflowX))
      return true;
  }
  return false;
};

/** 밀리는 방향은 CSS가 문서 맨 위 요소에서 읽는다. */
const setSlideDirection = (direction: 'next' | 'prev') => {
  document.documentElement.dataset.studySlide = direction;
};

export default function StudyPager({ pathname, children }: { pathname: string; children: ReactNode }) {
  const navigate = useNavigate();
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const activeIndex = STUDY_TABS.findIndex(({ path }) => path === pathname);

  // 처음 넘길 때 로딩 화면이 끼지 않도록 옆 화면 코드를 미리 받는다.
  useEffect(() => {
    void import('@/pages/report/graduation');
    void import('@/pages/myPage/academicRecords');
    if (STUDY_TABS.some(({ target }) => target === 'roadmap')) void import('@/pages/roadmap');
  }, []);

  const prepare = (index: number) => {
    const tab = STUDY_TABS[index];
    if (!tab) return;
    trackEvent('nav_click', { nav_target: tab.target, nav_area: 'study_tabs' });
    setSlideDirection(index > activeIndex ? 'next' : 'prev');
  };

  const startSwipe = ({ touches, target, currentTarget }: TouchEvent<HTMLDivElement>) => {
    const touch = touches[0];
    // 포털로 띄운 시트와 창의 손짓도 React 이벤트로 올라오므로 화면 안에서 시작한 것만 받는다.
    const isInside = target instanceof Element && currentTarget.contains(target);
    touchStart.current =
      touch && touches.length === 1 && isInside && !isSwipeBlocked(target, currentTarget)
        ? { x: touch.clientX, y: touch.clientY }
        : null;
  };
  const endSwipe = ({ changedTouches }: TouchEvent<HTMLDivElement>) => {
    const [start, end] = [touchStart.current, changedTouches[0]];
    touchStart.current = null;
    if (!start || !end) return;
    const step = getSwipeStep(end.clientX - start.x, end.clientY - start.y);
    if (!step) return;
    const index = activeIndex + step;
    const tab = STUDY_TABS[index];
    if (!tab) return;
    prepare(index);
    navigate(tab.path, { viewTransition: true });
  };

  return (
    <>
      <StudyShortcuts />
      <nav
        aria-label="학업 화면"
        className="relative mx-4 mt-4 flex rounded-[14px] bg-coolgray-10 p-1 max-lg:mr-20 redesign:max-lg:mr-4 redesign:mt-3 lg:hidden"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-1 rounded-[11px] bg-white shadow-sm transition-transform duration-400 ease-out motion-reduce:transition-none"
          style={{
            width: `calc((100% - 8px) / ${STUDY_TABS.length})`,
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />
        {STUDY_TABS.map((tab, index) => (
          <Link
            key={tab.path}
            to={tab.path}
            viewTransition
            aria-current={index === activeIndex ? 'page' : undefined}
            onClick={() => prepare(index)}
            className={`relative flex min-h-10 flex-1 items-center justify-center rounded-[11px] text-[15px] font-medium transition-colors ${
              index === activeIndex ? 'text-primary-90' : 'text-coolgray-60'
            }`}
          >
            {tab.name}
          </Link>
        ))}
      </nav>
      <div
        data-study-page
        className="flex flex-1 flex-col"
        onTouchStart={startSwipe}
        onTouchEnd={endSwipe}
        onTouchCancel={() => (touchStart.current = null)}
      >
        {children}
      </div>
    </>
  );
}
