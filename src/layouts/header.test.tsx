/** [공용] 상단 헤더의 메뉴 열기·선택 GA 기록 검사 */
import { Children, isValidElement, type ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';

import Header from '@/layouts/header';

const mocks = vi.hoisted(() => ({ trackEvent: vi.fn(), setIsMenuOpen: vi.fn(), isMenuOpen: false, pathname: '/' }));

vi.mock('@/utils/analytics/analytics', () => ({ trackEvent: mocks.trackEvent }));
vi.mock('react-router-dom', () => ({ Link: 'a', useLocation: () => ({ pathname: mocks.pathname }) }));
// 화면을 띄우지 않고 헤더가 돌려준 요소에서 클릭 처리만 꺼내 확인한다.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useState: () => [mocks.isMenuOpen, mocks.setIsMenuOpen],
  useEffect: () => {},
}));

type TClickable = { 'onClick'?: () => void; 'children'?: ReactNode; 'aria-label'?: string };
const collect = (node: ReactNode, found: TClickable[] = []) => {
  Children.forEach(node, (child) => {
    if (!isValidElement<TClickable>(child)) return;
    if (child.props.onClick) found.push(child.props);
    collect(child.props.children, found);
  });
  return found;
};
type TLinkProps = { to?: string; children?: ReactNode };
const findLinks = (node: ReactNode, to: string): TLinkProps[] =>
  Children.toArray(node).flatMap((child) => {
    if (!isValidElement<TLinkProps>(child)) return [];
    return [...(child.props.to === to ? [child.props] : []), ...findLinks(child.props.children, to)];
  });
const linkText = ({ children }: TLinkProps) =>
  isValidElement<TLinkProps>(children) ? children.props.children : children;
const clickAll = () =>
  collect(Header()).forEach((props) => {
    if (props['aria-label'] !== '메뉴 열기') props.onClick?.();
  });
const selected = (area: string) =>
  mocks.trackEvent.mock.calls
    .filter(([name, params]) => name === 'nav_click' && params.nav_area === area)
    .map(([, params]) => params.nav_target);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isMenuOpen = false;
  mocks.pathname = '/';
});

it('햄버거 버튼을 누르면 메뉴를 열고 한 번만 기록함', () => {
  collect(Header())
    .find((props) => props['aria-label'] === '메뉴 열기')
    ?.onClick?.();
  expect(mocks.trackEvent.mock.calls).toEqual([['nav_menu_open']]);
  expect(mocks.setIsMenuOpen).toHaveBeenCalledWith(true);
});

it('메뉴 선택은 위치별로 모든 메뉴를 기록함', () => {
  mocks.isMenuOpen = true;
  clickAll();
  const items = ['graduation', 'map', 'clubs', 'games', 'faq', 'awards', 'mandalart', 'support', 'my_page'];
  expect(selected('top')).toEqual(['home', ...items]);
  expect(selected('drawer')).toEqual(items);
  // 배경과 닫기 버튼은 메뉴 선택으로 세지 않는다.
  expect(mocks.setIsMenuOpen.mock.calls).toEqual(Array.from({ length: items.length + 2 }, () => [false]));
  expect(mocks.trackEvent).toHaveBeenCalledTimes(items.length * 2 + 1);
});

it('관리자 화면 헤더는 메뉴 선택을 기록하지 않음', () => {
  mocks.pathname = '/admin/faqs';
  expect(collect(Header())).toHaveLength(0);
});

it('학생 화면으로 돌아가는 버튼은 관리자 화면 헤더에만 보임', () => {
  const homeLinkTexts = () => findLinks(Header(), '/').map(({ children }) => children);
  expect(homeLinkTexts()).not.toContain('학생 화면 전환');
  mocks.pathname = '/admin/faqs';
  expect(homeLinkTexts()).toEqual(['학생 화면 전환']);
});

it('어워즈 공개 시 FAQ 뒤에만 추가하고 PC와 드로어 선택을 구분함', async () => {
  mocks.isMenuOpen = true;
  vi.stubEnv('VITE_FEATURE_MANDALART', 'false');
  vi.resetModules();
  vi.stubEnv('VITE_FEATURE_AWARDS', 'true');
  try {
    const { default: FlaggedHeader } = await import('@/layouts/header');
    const header = FlaggedHeader();
    expect(findLinks(header, '/mandalart')).toHaveLength(0);
    expect(findLinks(header, '/awards').map(linkText)).toEqual(['올해의 어워즈', '올해의 어워즈']);
    collect(header).forEach((props) => {
      if (props['aria-label'] !== '메뉴 열기') props.onClick?.();
    });
    for (const area of ['top', 'drawer']) {
      expect(selected(area).slice(-4)).toEqual(['faq', 'awards', 'support', 'my_page']);
    }
    mocks.pathname = '/admin/faqs';
    expect(findLinks(FlaggedHeader(), '/awards')).toHaveLength(0);
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});

it('시즌 서비스 둘 다 끄면 메뉴에서 숨긴다', async () => {
  mocks.isMenuOpen = true;
  vi.resetModules();
  vi.stubEnv('VITE_FEATURE_AWARDS', 'false');
  vi.stubEnv('VITE_FEATURE_MANDALART', 'false');
  try {
    const { default: FlaggedHeader } = await import('@/layouts/header');
    const header = FlaggedHeader();
    expect(findLinks(header, '/awards')).toHaveLength(0);
    expect(findLinks(header, '/mandalart')).toHaveLength(0);
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});

it('수강 로드맵 메뉴는 기능 플래그를 켰을 때만 보임', async () => {
  const targets = () => {
    clickAll();
    return selected('top');
  };
  expect(targets()).not.toContain('roadmap');

  vi.resetModules();
  vi.stubEnv('VITE_FEATURE_ROADMAP', 'true');
  const { default: FlaggedHeader } = await import('@/layouts/header');
  vi.clearAllMocks();
  collect(FlaggedHeader()).forEach((props) => {
    if (props['aria-label'] !== '메뉴 열기') props.onClick?.();
  });
  expect(selected('top').slice(0, 4)).toEqual(['home', 'graduation', 'roadmap', 'map']);
  vi.unstubAllEnvs();
});

it('PC와 모바일 메뉴에서 어워즈 바로 뒤에 만다라트를 두고 클릭 위치를 기록함', async () => {
  mocks.isMenuOpen = true;
  expect(findLinks(Header(), '/mandalart')).toHaveLength(2);
  vi.resetModules();
  vi.stubEnv('VITE_FEATURE_MANDALART', 'true');
  vi.stubEnv('VITE_FEATURE_AWARDS', 'true');
  try {
    const { default: FlaggedHeader } = await import('@/layouts/header');
    const header = FlaggedHeader();
    expect(findLinks(header, '/mandalart').map(linkText)).toEqual(Array(2).fill('2027 만다라트 만들기'));
    collect(header).forEach((item) => item.onClick?.());
    for (const area of ['top', 'drawer']) {
      expect(selected(area).slice(-5)).toEqual(['faq', 'awards', 'mandalart', 'support', 'my_page']);
    }
    mocks.pathname = '/admin';
    expect(findLinks(FlaggedHeader(), '/mandalart')).toHaveLength(0);
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
