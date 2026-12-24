/** [학업] 학교 사이트로 바로 가는 아이콘 버튼 줄 (모바일). 폭이 모자라면 가로로 넘기고, 오른쪽은 알림 버튼 자리로 비운다. */
import type { ReactNode } from 'react';

import type { TNavTarget } from '@/constants/analytics';
import { FEATURES } from '@/constants/features';
import { DREAM_PATH_URL, ECLASS_URL, NDRIMS_URL, SCHOOL_NOTICE_URL } from '@/constants/links';
import { trackEvent } from '@/utils/analytics/analytics';

interface IShortcut {
  name: string;
  href: string;
  target: TNavTarget;
  background: string;
  icon: ReactNode;
}

const SHORTCUTS: IShortcut[] = [
  {
    name: '이클래스',
    href: ECLASS_URL,
    target: 'eclass',
    background: 'linear-gradient(160deg, #9db8ff, #6485ea)',
    icon: (
      <>
        <rect x="3" y="4.5" width="18" height="12" rx="2.5" />
        <path d="M8.5 20h7M10.5 8.2v4.6l3.8-2.3z" />
      </>
    ),
  },
  {
    name: 'nDRIMS',
    href: NDRIMS_URL,
    target: 'ndrims',
    background: 'linear-gradient(160deg, #ffb765, #f98020)',
    icon: (
      <>
        <path d="M6 3.5h8l4.5 4.5v10a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 18V4" />
        <path d="M13.5 3.8V8.5h4.7M9 12.5h6M9 16h4" />
      </>
    ),
  },
  {
    name: '드림패스',
    href: DREAM_PATH_URL,
    target: 'dream_path',
    background: 'linear-gradient(160deg, #c3b0fb, #8f78e0)',
    icon: <path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />,
  },
  {
    name: '학교공지',
    href: SCHOOL_NOTICE_URL,
    target: 'school_notice',
    background: 'linear-gradient(160deg, #ffaaa0, #ee7468)',
    icon: (
      <>
        <path d="M4 9.8v4.4a1.3 1.3 0 0 0 1.3 1.3H8l8.5 4V4.5L8 8.5H5.3A1.3 1.3 0 0 0 4 9.8Z" />
        <path d="M8 15.5V20M19.8 10v4" />
      </>
    ),
  },
];

export default function StudyShortcuts() {
  if (!FEATURES.BOTTOM_BAR || !FEATURES.REDESIGN) return null;
  return (
    <nav
      aria-label="학교 사이트 바로가기"
      className="mt-3 mr-20 flex gap-2 overflow-x-auto overscroll-x-contain pr-2 pl-4 [scrollbar-width:none] lg:hidden"
    >
      {SHORTCUTS.map(({ name, href, target, background, icon }) => (
        <a
          key={target}
          href={href}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackEvent('nav_click', { nav_target: target, nav_area: 'study_shortcuts' })}
          className="flex w-16 shrink-0 flex-col items-center gap-1.5 py-1 text-[12px] leading-4 font-medium text-coolgray-90 transition-transform active:scale-95"
        >
          <span
            aria-hidden="true"
            style={{ background }}
            className="flex h-13 w-13 items-center justify-center rounded-[16px] text-white shadow-sm"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-7 w-7"
            >
              {icon}
            </svg>
          </span>
          {name}
        </a>
      ))}
    </nav>
  );
}
