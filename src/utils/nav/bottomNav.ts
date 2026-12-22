/** [공용 > 바텀바] 탭 목록과 주소에 맞는 탭 고르기 */
import type { TNavTarget } from '@/constants/analytics';

export type TBottomTab = { key: string; name: string; path: string; target: TNavTarget; roots: readonly string[] };

// roots: 이 주소와 그 아래 화면에서 탭을 선택된 것으로 본다. 메뉴에서 빠진 화면은 들어가는 길이 있는 마이에 묶는다.
export const BOTTOM_TABS: readonly TBottomTab[] = [
  { key: 'home', name: '홈', path: '/', target: 'home', roots: [] },
  { key: 'map', name: '동글맵', path: '/map', target: 'map', roots: ['/map'] },
  {
    key: 'study',
    name: '학업',
    path: '/graduation',
    target: 'graduation',
    roots: ['/graduation', '/roadmap', '/upload', '/my-page/academic-records'],
  },
  { key: 'clubs', name: '동아리', path: '/clubs', target: 'clubs', roots: ['/clubs'] },
  {
    key: 'my',
    name: '마이',
    path: '/my-page',
    target: 'my_page',
    roots: ['/my-page', '/games', '/mystery', '/slitherlink', '/faq', '/notifications'],
  },
];

const isUnder = (pathname: string, root: string) => pathname === root || pathname.startsWith(`${root}/`);

/** 주소에 맞는 탭 순서. 학업 정보 관리처럼 여러 탭에 걸리면 앞 탭이 이긴다. 없으면 -1 */
export const findBottomTab = (pathname: string) =>
  BOTTOM_TABS.findIndex((tab) => pathname === tab.path || tab.roots.some((root) => isUnder(pathname, root)));

/** 바텀바를 두지 않는 화면. 관리자는 PC 전용이고, 회원 정보 입력은 끝내기 전에 다른 화면으로 갈 수 없다. */
export const hasBottomBar = (pathname: string) => !isUnder(pathname, '/admin') && pathname !== '/onboarding';
