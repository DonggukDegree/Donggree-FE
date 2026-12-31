/**
 * [공용] 상단 헤더
 * 모든 화면 위에 고정으로 놓이는 내비게이션. 로그인 상태와 관리자 권한에 따라 메뉴가 달라진다.
 *
 * 반응형: lg 미만(모바일 웹앱 뷰)에서는 가로 메뉴가 들어가지 않아 로고 + 햄버거만 남기고,
 * 나머지 항목은 우측 드로어로 옮긴다. 관리자 헤더는 PC 전용이라 그대로 두고, 오른쪽에 학생 화면으로 돌아가는 버튼을 둔다.
 * 새 디자인의 PC 오른쪽 메뉴는 고객지원, 알림, 마이페이지를 같은 크기의 둥근 버튼으로 둔다. 이름은 읽어 주는 이름과 말풍선으로 남긴다.
 */
import '@/layouts/headerAwards.css';
import '@/layouts/headerMandalart.css';

import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import Headset from '@/assets/headset.svg?react';
import UserThumb from '@/assets/profile/userThumb.svg?react';
import { BrandLogo } from '@/components/common/brandLogo';
import MemberAvatar from '@/components/common/memberAvatar';
import NotificationLink from '@/components/common/navigation/notificationLink';
import PageIcon from '@/components/common/pageIcon';
import type { TNavArea, TNavTarget } from '@/constants/analytics';
import { FEATURES } from '@/constants/features';
import { KAKAO_CHAT_URL } from '@/constants/links';
import useAdminAccess from '@/hooks/auth/useAdminAccess';
import useGrowthStage from '@/hooks/user/useGrowthStage';
import { useAuthStore } from '@/stores/authStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { canOpenAdminPath } from '@/utils/auth/adminAccess';

const NAV_ITEMS = [
  // 학업 리포트라는 이름은 수강 로드맵과 함께 공개한다.
  { name: FEATURES.ROADMAP ? '학업 리포트' : '졸업 판정', path: '/graduation', target: 'graduation' },
  ...(FEATURES.ROADMAP ? ([{ name: '수강 로드맵', path: '/roadmap', target: 'roadmap' }] as const) : []),
  { name: '동글맵', path: '/map', target: 'map' },
  { name: '동아리 쇼핑', path: '/clubs', target: 'clubs' },
  { name: '미니 게임', path: '/games', target: 'games' },
  { name: '자주 묻는 질문', path: '/faq', target: 'faq' },
  ...(FEATURES.AWARDS ? ([{ name: '올해의 어워즈', path: '/awards', target: 'awards' }] as const) : []),
  ...(FEATURES.MANDALART ? ([{ name: '2027 만다라트 만들기', path: '/mandalart', target: 'mandalart' }] as const) : []),
] as const;

function navLabel({ target, name }: (typeof NAV_ITEMS)[number]) {
  return target === 'awards' || target === 'mandalart' ? <span className="season-name">{name}</span> : name;
}

function navStyle(target: TNavTarget, active: boolean) {
  if (target === 'awards') return 'award-nav';
  if (target === 'mandalart') return 'mandalart-nav';
  return active ? 'bg-primary-30 text-primary-90' : 'text-coolgray-90';
}

const trackNav = (target: TNavTarget, area: TNavArea) =>
  trackEvent('nav_click', { nav_target: target, nav_area: area });

// 미니 게임 메뉴는 선택 화면과 각 게임 화면에서, 동글맵 메뉴는 장소 주소에서도 선택된 것으로 보여준다.
const GAME_PATHS = ['/games', '/mystery', '/slitherlink'];
const isActiveNav = (pathname: string, path: string) => {
  if (path === '/games') return GAME_PATHS.includes(pathname);
  if (path === '/map') return pathname === '/map' || pathname.startsWith('/map/');
  return pathname === path;
};

const ADMIN_NAV_ITEMS = [
  { name: 'PDF 리포트 테스트', path: '/admin/report-preview' },
  { name: '과목 관리', path: '/admin/course-classifications' },
  { name: '졸업 요건 관리', path: '/admin/graduation-requirements' },
  { name: 'FAQ 관리', path: '/admin/faqs' },
  { name: '신고 관리', path: '/admin/reports' },
  { name: '동아리 관리', path: '/admin/clubs' },
] as const;

// 모바일 드로어 안 항목 공통 스타일. (가로 배치가 아니라 세로 목록이므로 PC와 모양을 따로 둔다)
const DRAWER_ITEM_CLASS =
  'w-full rounded-lg px-4 py-3 text-left text-button-m hover:cursor-pointer hover:bg-primary-30 hover:text-primary-90';

export default function Header({ className = '' }: { className?: string } = {}) {
  const { pathname } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isAdminPage = pathname.startsWith('/admin');
  // 시즌 메뉴가 있을 때는 좁은 PC 화면에서도 한 줄에 들어가도록 조정한다.
  const seasonal = FEATURES.AWARDS || FEATURES.MANDALART;
  const seasonalPadding = FEATURES.MANDALART ? 'px-0.5 min-[1120px]:px-1 xl:px-1.5 min-[1440px]:px-3' : 'px-1 xl:px-3';
  const navPadding =
    seasonal && !isAdminPage ? seasonalPadding : `${FEATURES.ROADMAP ? 'px-2' : 'px-3'} xl:px-5 redesign:xl:px-3.5`;
  const navBaseClass = `whitespace-nowrap rounded-full redesign:rounded-xl ${navPadding} py-3 hover:cursor-pointer hover:text-primary-60`;

  const openMenu = () => {
    trackEvent('nav_menu_open');
    setIsMenuOpen(true);
  };
  const selectDrawerItem = (target: TNavTarget) => {
    trackNav(target, 'drawer');
    setIsMenuOpen(false);
  };

  // 드로어가 열려 있는 동안 뒤 화면이 같이 스크롤되지 않도록 막는다.
  useEffect(() => {
    if (!isMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMenuOpen]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const closeMenu = () => setIsMenuOpen(false);
    window.addEventListener('popstate', closeMenu);
    return () => window.removeEventListener('popstate', closeMenu);
  }, [isMenuOpen]);

  if (isAdminPage) {
    return (
      <header className="sticky top-0 z-50 w-full border-b border-coolgray-10 bg-white text-coolgray-90">
        <div className="flex items-center justify-between gap-3 px-4 py-2 lg:px-8 xl:px-16">
          <div className="flex min-w-0 items-center gap-3 overflow-x-auto lg:gap-4 xl:gap-12">
            {/* 일반 헤더와 동일하게 로고 클릭 시 관리자 메인(/admin)으로 이동하도록 Link로 감싼다. */}
            <Link to="/admin" className="shrink-0">
              {/* 좁은 화면에서는 메뉴가 가려지지 않도록 로고를 줄인다. */}
              <BrandLogo
                className={
                  FEATURES.PWA
                    ? 'hover:cursor-pointer h-5.5 w-auto lg:h-9 lg:w-auto'
                    : 'hover:cursor-pointer w-24 lg:w-40 h-auto'
                }
              />
            </Link>
            <AdminNav pathname={pathname} navBaseClass={navBaseClass} />
          </div>
          {/* 관리자 화면에서 나가는 유일한 버튼이라, 좁은 화면에서 가로로 스크롤되는 메뉴 밖에 두어 항상 보이게 한다. */}
          <Link
            to="/"
            className="shrink-0 whitespace-nowrap rounded-full border border-primary-60 bg-white px-4 py-2 text-button-s text-primary-60 hover:cursor-pointer hover:bg-primary-30"
          >
            학생 화면 전환
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header
      className={`sticky top-0 z-50 w-full bg-page redesign:lg:bg-page/75 redesign:lg:backdrop-blur-xl text-coolgray-90 ${className}`}
    >
      <div className="flex items-center justify-between py-2 px-5 lg:px-8 xl:px-16 redesign:lg:mx-auto redesign:lg:h-16 redesign:lg:max-w-336 redesign:xl:px-8">
        <div className={`flex items-center gap-4 ${FEATURES.MANDALART ? 'xl:gap-6 min-[1440px]:gap-12' : 'xl:gap-12'}`}>
          <Link to="/" onClick={() => trackNav('home', 'top')} className="shrink-0">
            <BrandLogo
              className={
                FEATURES.PWA
                  ? 'hover:cursor-pointer h-7.25 w-auto lg:h-8 lg:w-auto'
                  : 'hover:cursor-pointer w-32 lg:w-40 h-auto'
              }
            />
          </Link>
          {/* 가로 메뉴는 PC 전용. 모바일에서는 아래 드로어가 대신한다. */}
          <div className={`hidden lg:flex items-center ${seasonal ? 'gap-1 xl:gap-2' : 'gap-2'} text-button-m`}>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => trackNav(item.target, 'top')}
                aria-current={isActiveNav(pathname, item.path) ? 'page' : undefined}
                className={`${navBaseClass} ${navStyle(item.target, isActiveNav(pathname, item.path))}`}
              >
                {navLabel(item)}
              </Link>
            ))}
          </div>
        </div>
        {FEATURES.REDESIGN && <HeaderActions />}
        <div
          className={`hidden lg:flex redesign:hidden shrink-0 items-center gap-4 xl:gap-8 text-body-m${FEATURES.MANDALART ? ' lg:max-xl:[&_span]:sr-only' : ''}`}
        >
          {/* 고객지원: 카카오 채널 채팅으로 연결 */}
          <a
            href={KAKAO_CHAT_URL}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackNav('support', 'top')}
            className="flex items-center gap-2 whitespace-nowrap py-3 hover:cursor-pointer"
          >
            <Headset className="w-5 h-5" />
            <span>고객지원</span>
          </a>
          <Link
            to="/my-page"
            onClick={() => trackNav('my_page', 'top')}
            className="flex items-center gap-2 whitespace-nowrap hover:cursor-pointer"
          >
            <PageIcon
              name="my-page"
              className="size-8 shrink-0 object-contain"
              fallback={<UserThumb className="size-8" />}
            />
            <span>마이페이지</span>
          </Link>
        </div>

        {/* 모바일 햄버거 버튼 */}
        <button
          type="button"
          aria-label="메뉴 열기"
          aria-expanded={isMenuOpen}
          onClick={openMenu}
          className="lg:hidden p-2 cursor-pointer text-coolgray-90"
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* 모바일 드로어. 열렸을 때만 마운트하고, 배경을 누르면 닫힌다. */}
      {isMenuOpen && (
        <div className="lg:hidden fixed inset-0">
          <button
            type="button"
            aria-label="메뉴 닫기"
            onClick={() => setIsMenuOpen(false)}
            className="absolute inset-0 w-full bg-overlay animate-fade-in cursor-default"
          />
          <nav className="absolute right-0 top-0 h-full w-64 max-w-[80%] overflow-y-auto bg-white p-4 flex flex-col gap-1 shadow-xl">
            <div className="flex justify-end">
              <button
                type="button"
                aria-label="메뉴 닫기"
                onClick={() => setIsMenuOpen(false)}
                className="p-2 cursor-pointer text-coolgray-60"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden
                >
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* 화면을 이동하면 드로어도 함께 닫는다. (effect 대신 각 항목의 클릭에서 닫는다) */}
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => selectDrawerItem(item.target)}
                aria-current={pathname === item.path ? 'page' : undefined}
                className={`${DRAWER_ITEM_CLASS} ${navStyle(item.target, pathname === item.path)}`}
              >
                {navLabel(item)}
              </Link>
            ))}

            <a
              href={KAKAO_CHAT_URL}
              target="_blank"
              rel="noreferrer"
              onClick={() => selectDrawerItem('support')}
              className={`${DRAWER_ITEM_CLASS} flex items-center gap-2 text-coolgray-90`}
            >
              <Headset className="w-5 h-5" />
              <span>고객지원</span>
            </a>
            <Link
              to="/my-page"
              onClick={() => selectDrawerItem('my_page')}
              className={`${DRAWER_ITEM_CLASS} flex items-center gap-2 text-coolgray-90`}
            >
              <PageIcon
                name="my-page"
                className="size-5 shrink-0 object-contain"
                fallback={<UserThumb className="size-5" />}
              />
              <span>마이페이지</span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

const ACTION_CLASS =
  'flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-coolgray-90/6 hover:text-primary-90';

// 새 디자인의 PC 오른쪽 메뉴
function HeaderActions() {
  const isLoggedIn = useAuthStore((state) => state.accessToken !== null);
  // 모바일에서는 이 메뉴가 숨겨져 있으므로 프로필 이미지를 고르려고 성적표를 조회하지 않는다.
  const [isDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const stage = useGrowthStage(isLoggedIn && isDesktop);
  return (
    <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
      <a
        href={KAKAO_CHAT_URL}
        target="_blank"
        rel="noreferrer"
        title="고객지원"
        aria-label="고객지원"
        onClick={() => trackNav('support', 'top')}
        className={ACTION_CLASS}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="h-6.5 w-6.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 4a8 8 0 0 1 8 8c0 4.4-3.6 7.6-8 7.6-1.2 0-2.4-.2-3.4-.7L4.5 20l1-3.5A7.6 7.6 0 0 1 4 12a8 8 0 0 1 8-8z" />
          <path d="M9.8 10.2a2.2 2.2 0 1 1 3.2 2c-.7.4-1 .8-1 1.4M12 16.1v.1" />
        </svg>
      </a>
      {FEATURES.PWA && <NotificationLink title="알림" className={ACTION_CLASS} />}
      <Link
        to="/my-page"
        title="마이페이지"
        onClick={() => trackNav('my_page', 'top')}
        className="ml-1 flex h-11 items-center gap-1.5 rounded-xl pr-3.5 pl-2 text-[15px] font-medium whitespace-nowrap transition-colors hover:bg-coolgray-90/6"
      >
        <MemberAvatar stage={stage} className="h-9 w-9" />
        마이
      </Link>
    </div>
  );
}

// 관리자 헤더 메뉴. 승인된 교직원에게는 열 수 있는 화면(과목·졸업 요건·FAQ·PDF 테스트)만 보여 준다.
// 관리자 화면에서만 그려 교직원 승인 확인(내 정보 조회)이 다른 화면 헤더에서 일어나지 않게 한다.
function AdminNav({ pathname, navBaseClass }: { pathname: string; navBaseClass: string }) {
  const { access } = useAdminAccess();
  return (
    <div className="flex items-center gap-2 text-button-m">
      {ADMIN_NAV_ITEMS.filter((item) => canOpenAdminPath(access, item.path)).map((item) => (
        <Link
          key={item.name}
          to={item.path}
          className={`${navBaseClass} ${
            isActiveNav(pathname, item.path) ? 'bg-primary-30 text-primary-90' : 'text-coolgray-90'
          }`}
        >
          {item.name}
        </Link>
      ))}
    </div>
  );
}
