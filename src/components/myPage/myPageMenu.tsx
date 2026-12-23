/**
 * [마이페이지] 더보기 메뉴 (모바일)
 * 바텀바에 없는 화면으로 가는 길. 햄버거 메뉴와 푸터에 있던 항목을 모았다. PC는 상단 메뉴와 푸터를 그대로 쓴다.
 */
import { Link } from 'react-router-dom';

import type { TNavTarget } from '@/constants/analytics';
import { FEATURES } from '@/constants/features';
import { INSTAGRAM_URL, KAKAO_CHAT_URL, PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '@/constants/links';
import { trackEvent } from '@/utils/analytics/analytics';

type TMenuItem = { name: string; target?: TNavTarget } & ({ path: string } | { href: string });

// 자주 쓰는 화면과 문의, 약관을 카드 두 개로 나눈다.
const GROUPS: { label: string; items: TMenuItem[] }[] = [
  {
    label: '더보기',
    items: [
      { name: '미니 게임', path: '/games', target: 'games' },
      { name: '자주 묻는 질문', path: '/faq', target: 'faq' },
      { name: '인스타그램', href: INSTAGRAM_URL, target: 'instagram' },
    ],
  },
  {
    label: '문의와 약관',
    items: [
      { name: '고객지원', href: KAKAO_CHAT_URL, target: 'support' },
      { name: '개인정보처리방침', href: PRIVACY_POLICY_URL },
      { name: '서비스이용약관', href: TERMS_OF_SERVICE_URL },
    ],
  },
];

const ITEM_CLASS =
  'flex min-h-14 items-center justify-between border-b border-coolgray-10 text-body-m font-medium text-coolgray-90 last:border-b-0';

export default function MyPageMenu() {
  if (!FEATURES.BOTTOM_BAR) return null;
  const track = (target?: TNavTarget) => {
    if (target) trackEvent('nav_click', { nav_target: target, nav_area: 'my_page' });
  };
  return GROUPS.map(({ label, items }) => (
    <nav
      key={label}
      aria-label={label}
      className="surface w-full rounded-2xl border border-coolgray-10 bg-white px-5 lg:hidden"
    >
      {items.map((item) =>
        'path' in item ? (
          <Link key={item.name} to={item.path} onClick={() => track(item.target)} className={ITEM_CLASS}>
            {item.name}
            <span aria-hidden="true" className="text-coolgray-30">
              ›
            </span>
          </Link>
        ) : (
          <a
            key={item.name}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            onClick={() => track(item.target)}
            className={ITEM_CLASS}
          >
            {item.name}
            {/* 동그리 밖으로 나가는 링크 */}
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="-mr-1 h-4 w-4 text-coolgray-30"
            >
              <path d="M4.5 11.5l7-7M6 4.5h5.5V10" />
            </svg>
          </a>
        ),
      )}
    </nav>
  ));
}
