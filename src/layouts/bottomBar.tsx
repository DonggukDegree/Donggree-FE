/**
 * [공용] 모바일 바텀바와 상단 알림 버튼
 * lg 미만에서 상단 로고와 햄버거 메뉴를 대신한다. 누르면 물방울이 미끄러지고, 밀어서 놓으면 그 자리의 탭으로 간다.
 * 알림 버튼은 화면마다 오른쪽 위에 버튼이 있는 동글맵과 게임 화면에는 두지 않는다.
 */
import '@/layouts/bottomBar.css';

import { type ReactNode, useEffect, useEffectEvent, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import useBarVisibility from '@/hooks/nav/useBarVisibility';
import { trackEvent } from '@/utils/analytics/analytics';
import { BOTTOM_TABS, findBottomTab, type TBottomTab } from '@/utils/nav/bottomNav';
import { createLiquidLens } from '@/utils/nav/liquidLens';

const TAB_CLASS =
  'flex h-13.5 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] leading-4 font-semibold';
const ICONS: Record<string, ReactNode> = {
  home: <path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  map: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.4" />
    </>
  ),
  study: <path d="M2.5 9L12 4.5 21.5 9 12 13.5zM6.5 11v5c3 2.6 8 2.6 11 0v-5" />,
  clubs: (
    <>
      <circle cx="9" cy="9" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 5.8a3.5 3.5 0 0 1 0 6.4M18 14.5c2.2.8 3.5 2.8 3.5 5.5" />
    </>
  ),
  my: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c0-4 3.3-6.5 7.5-6.5s7.5 2.5 7.5 6.5" />
    </>
  ),
};
const ALARM_HIDDEN_ROOTS = ['/map', '/mystery', '/slitherlink'];

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="h-5.75 w-5.75 shrink-0"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

const TabFace = ({ tab }: { tab: TBottomTab }) => (
  <>
    <Icon>{ICONS[tab.key]}</Icon>
    <span>{tab.name}</span>
  </>
);

export default function BottomBar({ pathname }: { pathname: string }) {
  const navigate = useNavigate();
  const isHidden = useBarVisibility(pathname);
  const active = findBottomTab(pathname);
  const barRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const lens = useRef<ReturnType<typeof createLiquidLens> | null>(null);
  const hasAlarm = !ALARM_HIDDEN_ROOTS.some((root) => pathname === root || pathname.startsWith(`${root}/`));

  const track = (tab: TBottomTab) => trackEvent('nav_click', { nav_target: tab.target, nav_area: 'bottom_bar' });
  const selectByDrag = useEffectEvent((index: number) => {
    const tab = BOTTOM_TABS[index];
    if (!tab) return;
    track(tab);
    navigate(tab.path);
  });

  useEffect(() => {
    const [bar, tabs, lensElement, copy] = [barRef.current, tabsRef.current, lensRef.current, copyRef.current];
    if (!bar || !tabs || !lensElement || !copy) return;
    const created = createLiquidLens({ bar, tabs, lens: lensElement, copy }, BOTTOM_TABS.length, (index) =>
      selectByDrag(index),
    );
    lens.current = created;
    return () => {
      lens.current = null;
      created.destroy();
    };
  }, []);

  useEffect(() => lens.current?.aim(active), [active]);

  const notify = () => {
    trackEvent('notification_click');
    toast('알림은 아직 지원하지 않는 기능이에요.', { id: 'notification-unavailable' });
  };

  return (
    <>
      {hasAlarm && (
        <button
          type="button"
          aria-label="알림"
          onClick={notify}
          data-hidden={isHidden}
          className={`top-alarm liquid-glass top-3 right-4 z-45 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-coolgray-90 lg:hidden ${pathname === '/' ? 'fixed' : 'absolute'}`}
        >
          <Icon>
            <path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10zM10 20a2.2 2.2 0 0 0 4 0" />
          </Icon>
        </button>
      )}
      <nav
        ref={barRef}
        aria-label="주요 메뉴"
        data-hidden={isHidden}
        className="bottom-bar liquid-glass fixed inset-x-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-45 mx-auto max-w-105 rounded-[34px] p-1.5 lg:hidden"
      >
        <div ref={tabsRef} className="flex">
          {BOTTOM_TABS.map((tab, index) => (
            <Link
              key={tab.key}
              to={tab.path}
              draggable={false}
              aria-current={index === active ? 'page' : undefined}
              onClick={() => track(tab)}
              className={`${TAB_CLASS} text-coolgray-90/80 focus-visible:outline-3 focus-visible:outline-primary-60`}
            >
              <TabFace tab={tab} />
            </Link>
          ))}
        </div>
        <div
          ref={lensRef}
          aria-hidden="true"
          className="bottom-bar-lens pointer-events-none absolute top-1.5 left-1.5 h-13.5 overflow-hidden rounded-[28px]"
        >
          <div ref={copyRef} className="absolute top-0 left-0 flex">
            {BOTTOM_TABS.map((tab) => (
              <span
                key={tab.key}
                className={`${TAB_CLASS} text-[#d04a08] redesign:in-data-[theme=dark]:text-primary-90`}
              >
                <TabFace tab={tab} />
              </span>
            ))}
          </div>
        </div>
      </nav>
    </>
  );
}
