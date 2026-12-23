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

const ITEMS: TMenuItem[] = [
  { name: '미니 게임', path: '/games', target: 'games' },
  { name: '자주 묻는 질문', path: '/faq', target: 'faq' },
  { name: '고객지원', href: KAKAO_CHAT_URL, target: 'support' },
  { name: '인스타그램', href: INSTAGRAM_URL, target: 'instagram' },
  { name: '개인정보처리방침', href: PRIVACY_POLICY_URL },
  { name: '서비스이용약관', href: TERMS_OF_SERVICE_URL },
];

const ITEM_CLASS =
  'flex min-h-14 items-center justify-between border-b border-coolgray-10 text-body-m font-medium text-coolgray-90 last:border-b-0';

export default function MyPageMenu() {
  if (!FEATURES.BOTTOM_BAR) return null;
  const track = (target?: TNavTarget) => {
    if (target) trackEvent('nav_click', { nav_target: target, nav_area: 'my_page' });
  };
  return (
    <nav aria-label="더보기" className="surface w-full rounded-2xl border border-coolgray-10 bg-white px-5 lg:hidden">
      {ITEMS.map((item) => {
        const content = (
          <>
            {item.name}
            <span aria-hidden="true" className="text-coolgray-30">
              ›
            </span>
          </>
        );
        return 'path' in item ? (
          <Link key={item.name} to={item.path} onClick={() => track(item.target)} className={ITEM_CLASS}>
            {content}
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
            {content}
          </a>
        );
      })}
    </nav>
  );
}
