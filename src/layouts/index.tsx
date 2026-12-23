/**
 * [레이아웃] 공통 레이아웃
 * 헤더/푸터 사이에 각 화면(Outlet)을 끼우고, 전역 모달과 스크롤 위치 복원을 함께 얹는다.
 * 화면은 라우트 단위로 코드 분할되어 있어 Suspense 경계가 필요하다.
 *
 * 반응형: lg(1024px) 미만은 모바일 웹앱 뷰라, 본문을 640px(max-w-160) 셸 안에 가운데로 모은다.
 * iPhone은 셸이 화면을 꽉 채우고, iPad 세로(768)처럼 셸보다 넓은 화면은 좌우가 흰 배경으로 남는다.
 * lg 이상에서는 상한을 풀어 기존 PC 레이아웃 그대로 둔다.
 * 단 관리자 화면은 PC 전용이라 셸을 씌우면 표가 오히려 더 좁아지므로 상한에서 제외한다.
 * 화면 전체 로딩(Loading 'page')이 떠 있는 동안에는 푸터를 숨긴다. 로딩 때 보이던 푸터가 내용이 뜨며 밀려나면
 * 화면 밀림(CLS)으로 잡히므로 내용과 함께 나타나게 한다. 화면 안쪽 로딩에 걸리지 않도록 셸의 바로 아래만 본다.
 * 자리는 남기고 보이지만 않게 한다. 자리까지 없애면 푸터 글자로 미리 받던 글꼴이 늦어져 내용 표시가 0.3~0.5초 늦었다.
 * 바텀바를 켜면 모바일에서 상단 헤더를 빼고 아래에 바텀바를 둔다. 푸터 링크는 마이페이지에 있어 소개 화면(홈)에서만 남긴다.
 * 동글맵은 헤더 아래 화면 전체가 지도라 폭 상한·푸터·페이지 스크롤을 모두 뺀다.
 */
import { Suspense } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';

import Loading from '@/components/common/feedback/loading';
import StudyPager from '@/components/common/navigation/studyPager';
import ModalProvider from '@/components/common/overlays/modalProvider';
import MysteryBackdrop from '@/components/mystery/mysteryBackdrop';
import { FEATURES } from '@/constants/features';
import { isStudyPage } from '@/constants/studyTabs';
import useTheme from '@/hooks/useTheme';
import BottomBar from '@/layouts/bottomBar';
import Footer from '@/layouts/footer';
import Header from '@/layouts/header';
import { hasBottomBar } from '@/utils/nav/bottomNav';

export default function Layout() {
  const { pathname } = useLocation();
  useTheme(pathname);
  const isAdminPage = pathname.startsWith('/admin');
  // 장소 주소(/map/places/{id})도 같은 지도 화면이다.
  const isMapPage = pathname === '/map' || pathname.startsWith('/map/');
  const isMysteryPage = pathname === '/mystery';
  const isBarMode = FEATURES.BOTTOM_BAR && hasBottomBar(pathname);
  const isFooterHiddenOnMobile = isBarMode && pathname !== '/';

  const page = (
    <Suspense fallback={<Loading />}>
      <Outlet />
    </Suspense>
  );

  return (
    <div
      className={`relative w-full flex flex-col bg-page ${isBarMode ? 'max-lg:[--mobile-header:0px]' : ''} ${isMysteryPage ? 'mystery-layout' : ''} ${isMapPage ? 'h-dvh overflow-hidden' : 'min-h-dvh'}`}
    >
      {isMysteryPage && <MysteryBackdrop />}
      {/* 셸. flex-1 + flex-col을 이어받아야 화면이 짧은 페이지(404 등)의 flex-1이 그대로 동작한다. */}
      <div
        className={`mx-auto w-full flex-1 flex flex-col [&:has(>[data-page-loading],>[data-study-page]>[data-page-loading])>footer]:invisible ${
          isAdminPage || isMapPage ? 'max-w-none' : 'max-w-160 lg:max-w-none'
        } ${isMapPage ? 'min-h-0' : ''} ${isMysteryPage ? 'mystery-layout-content' : ''} ${isBarMode && !isMapPage ? 'max-lg:pb-26' : ''}`}
      >
        <Header className={isBarMode ? 'max-lg:hidden' : ''} />
        {isStudyPage(pathname) ? <StudyPager pathname={pathname}>{page}</StudyPager> : page}
        {!isMapPage && <Footer className={isFooterHiddenOnMobile ? 'max-lg:hidden' : ''} />}
      </div>
      {isBarMode && <BottomBar pathname={pathname} />}
      {/* 모달·토스트는 셸이 아니라 뷰포트 기준으로 떠야 하므로 셸 밖에 둔다. */}
      <ModalProvider />
      <ScrollRestoration />
    </div>
  );
}
