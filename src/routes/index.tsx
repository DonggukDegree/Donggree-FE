import type { ComponentType, ReactNode } from 'react';
/**
 * [라우팅] 라우터 정의
 * 게이트는 3단으로 겹쳐 둔다.
 *  ProtectedRoute(인증 → 온보딩 강제) → StudentRoute(동국대 학생 전용) → ReportGate(성적표 필요) → AdminRoute(관리자 권한)
 * 홈·자주 묻는 질문·미니 게임 선택·울타리치기·동글맵·동아리 쇼핑 목록·로그인·콜백·404는 인증 없이 접근할 수 있다.
 * 동글맵·동아리 쇼핑 목록은 PublicViewerRoute가 로그인 회원에게만 온보딩을 강제한다.
 *
 * 코드 분할: 첫 화면(홈·로그인·콜백·404)만 즉시 로드하고 나머지는 lazy로 나눈다.
 * 특히 관리자 3종은 일반 사용자가 평생 열지 않는 화면이라 초기 번들에 들어갈 이유가 없다.
 * 공개 화면의 첫 진입은 라우터가, 회원 전용 화면의 코드 대기는 Layout의 Suspense가 공용 로딩을 띄운다.
 */
import { preload } from 'react-dom';
import { createBrowserRouter, Navigate } from 'react-router-dom';

import badges from '@/assets/awards/badges.webp';
import lettering from '@/assets/awards/lettering.webp';
import stage from '@/assets/awards/stage.webp';
import firstCard from '@/assets/mandalart/card2.webp';
import Loading from '@/components/common/feedback/loading';
import { FEATURES } from '@/constants/features';
import Layout from '@/layouts';
import AuthCallback from '@/pages/auth/authCallback';
import Login from '@/pages/auth/login';
import NotFound from '@/pages/exception/notFound';
import ServerError from '@/pages/exception/serverError';
import Home from '@/pages/home';
import AdminRoute from '@/routes/adminRoute';
import ClubWriteGate from '@/routes/clubWriteGate';
import GraduationRoute from '@/routes/graduationRoute';
import {
  AcademicRecords,
  AdminClubEdit,
  AdminClubRegister,
  AdminClubs,
  AdminCourseClassifications,
  AdminFaqs,
  AdminGraduationRequirements,
  AdminReportPreview,
  AdminReports,
  ClubEdit,
  ClubRecruitment,
  ClubRegister,
  ClubRequestEdit,
  Curriculum,
  LegalPage,
  Mandalart,
  MyPage,
  Notifications,
  NotificationSettings,
  OnBoarding,
  Points,
  Profile,
  Roadmap,
  SchoolEmailVerification,
  UploadPage,
} from '@/routes/lazyPages';
import ProtectedRoute from '@/routes/protectedRoute';
import PublicViewerRoute from '@/routes/publicViewerRoute';
import ReportGate from '@/routes/reportGate';
import StudentRoute from '@/routes/studentRoute';
import TrackedPage from '@/routes/trackedPage';
import { ADMIN_HOME_PATH } from '@/utils/auth/adminAccess';

const tracked = (page: ReactNode) => <TrackedPage>{page}</TrackedPage>;

// 공개 화면은 라우터가 모듈을 준비한다. 실제 렌더링과 조회 기록은 각 게이트 안에서만 시작한다.
const publicPage = (load: () => Promise<{ default: ComponentType }>) => ({
  hydrateFallbackElement: <Loading />,
  errorElement: <ServerError source="render" />,
  lazy: async () => {
    const { default: Page } = await load();
    return { element: tracked(<Page />) };
  },
});

export const router = createBrowserRouter([
  // 인증 없이 접근 가능한 라우트 (로그인, OAuth 콜백)
  {
    path: '/login',
    element: tracked(<Login />),
  },
  // 콜백 경로는 /login/callback. (/auth/* 는 같은 도메인에서 백엔드로 라우팅되어 빨려들어가므로 피한다)
  { path: '/login/callback', element: <AuthCallback /> },
  {
    path: '/',
    element: <Layout />,
    children: [
      ...['privacy.html', 'terms.html', 'privacy', 'terms'].map((path) => ({
        path,
        element: tracked(<LegalPage />),
      })),
      // 홈, 자주 묻는 질문은 인증 없이 접근 가능한 public 라우트.
      {
        index: true,
        element: tracked(<Home />),
      },
      ...(FEATURES.AWARDS
        ? [
            {
              path: 'awards',
              ...publicPage(() => {
                // 첫 HTML부터 이미지를 받으면 공통 JS가 늦어진다. 앱 진입 후 페이지 코드와 함께 준비한다.
                // CSS 마스크와 같은 CORS 모드로 글자 이미지를 한 번만 받는다.
                preload(lettering, { as: 'image', crossOrigin: 'anonymous', fetchPriority: 'high' });
                preload(stage, { as: 'image' });
                preload(badges, { as: 'image' });
                return import('@/pages/awards');
              }),
            },
          ]
        : []),
      // 정각원의 비밀은 비회원도 같은 오늘의 사건을 푼다. 스트릭·통계·포인트는 로그인 회원만 서버에 쌓인다.
      {
        path: 'mystery',
        ...publicPage(() => import('@/pages/mystery')),
      },
      {
        path: 'faq',
        ...publicPage(() => import('@/pages/faq')),
      },
      // 미니 게임 선택 화면과 울타리치기는 비회원도 플레이한다. 기록·적립은 로그인 회원만 서버에 쌓인다.
      {
        path: 'games',
        ...publicPage(() => import('@/pages/games')),
      },
      {
        path: 'slitherlink',
        ...publicPage(() => import('@/pages/fence')),
      },
      // 동글맵은 비회원도 열람한다(장소 선택·쓰기 시도·15초 체류 시 로그인 유도). 쓰기 권한은 화면·서버에서 따로 확인한다.
      // 장소 주소(/map/places/{id})는 같은 지도 화면의 하위 경로라 장소를 바꿔도 지도가 다시 만들어지지 않는다.
      // 동아리 쇼핑 목록도 비회원이 열람한다(동아리 선택·찜·등록 시도·15초 체류 시 로그인 유도). 상세·쓰기는 로그인 회원만.
      {
        element: <PublicViewerRoute />,
        children: [
          ...(FEATURES.MANDALART
            ? [
                {
                  path: 'mandalart',
                  ...publicPage(() => {
                    preload(firstCard, { as: 'image', fetchPriority: 'high' });
                    return import('@/pages/mandalart');
                  }),
                },
              ]
            : []),
          {
            path: 'map',
            ...publicPage(() => import('@/pages/map')),
            children: [{ path: 'places/:placeId' }],
          },
          // 동아리별 주소(/clubs/{id})도 같은 목록 화면의 하위 경로라 상세를 오가도 목록이 다시 만들어지지 않는다.
          // 숫자가 아닌 /clubs/register 등은 정적 경로가 우선해 아래 쓰기 화면으로 간다.
          { path: 'clubs', ...publicPage(() => import('@/pages/clubs/index')), children: [{ path: ':clubId' }] },
        ],
      },
      // 그 외 라우트는 ProtectedRoute(인증 → 온보딩 게이트)를 통과해야 한다.
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: 'my-page',
            children: [
              {
                index: true,
                element: tracked(<MyPage />),
              },
              ...(FEATURES.MANDALART ? [{ path: 'mandalart', element: tracked(<Mandalart />) }] : []),
              {
                path: 'profile',
                element: tracked(<Profile />),
              },
              // 학교 이메일 인증·학업정보관리는 동국대 학생 전용이다.
              {
                element: <StudentRoute />,
                children: [
                  {
                    path: 'school-email-verification',
                    element: tracked(<SchoolEmailVerification />),
                  },
                  {
                    path: 'academic-records',
                    element: tracked(<AcademicRecords />),
                  },
                ],
              },
              {
                path: 'points',
                element: tracked(<Points />),
              },
              // 알림 설정과 알림 목록은 새 디자인과 함께 공개한다.
              ...(FEATURES.PWA ? [{ path: 'notifications', element: tracked(<NotificationSettings />) }] : []),
            ],
          },
          ...(FEATURES.PWA ? [{ path: 'notifications', element: tracked(<Notifications />) }] : []),
          {
            path: 'curriculum',
            element: tracked(<Curriculum />),
          },
          // 동아리 등록·수정·모집·다시 요청 화면은 로그인 후 학생 인증 게이트를 한 번 더 통과시킨다(교직원·외부인 불가).
          {
            path: 'clubs',
            children: [
              {
                element: <ClubWriteGate />,
                children: [
                  { path: 'register', element: tracked(<ClubRegister />) },
                  { path: 'edit', element: tracked(<ClubEdit />) },
                  { path: 'recruitment', element: tracked(<ClubRecruitment />) },
                  { path: 'requests/edit', element: tracked(<ClubRequestEdit />) },
                ],
              },
            ],
          },
          // 졸업 판정·성적표 업로드는 동국대 학생 전용이다. 교직원·외부인은 업로드로 보내지 않고 안내 화면을 본다.
          {
            element: <StudentRoute />,
            children: [
              // 졸업 판정은 성적표가 있어야 의미가 있으므로 리포트 게이트를 한 번 더 통과시킨다.
              {
                element: <ReportGate />,
                children: [
                  {
                    path: 'graduation',
                    element: <GraduationRoute />,
                  },
                ],
              },
              // 수강 로드맵은 신입생이 성적표 없이도 쓰므로 게이트를 거치지 않고, 성적표가 필요한지 화면에서 나눈다.
              ...(FEATURES.ROADMAP ? [{ path: 'roadmap', element: tracked(<Roadmap />) }] : []),
              {
                path: 'upload',
                element: tracked(<UploadPage />),
              },
            ],
          },
          {
            path: 'onboarding',
            element: tracked(<OnBoarding />),
          },
          {
            element: <AdminRoute />,
            children: [
              {
                path: 'admin',
                children: [
                  { index: true, element: <Navigate to={ADMIN_HOME_PATH} replace /> },
                  {
                    path: 'course-classifications',
                    element: tracked(<AdminCourseClassifications />),
                  },
                  {
                    path: 'graduation-requirements',
                    element: tracked(<AdminGraduationRequirements />),
                  },
                  {
                    path: 'faqs',
                    element: tracked(<AdminFaqs />),
                  },
                  {
                    path: 'report-preview',
                    element: tracked(<AdminReportPreview />),
                  },
                  {
                    path: 'reports',
                    element: tracked(<AdminReports />),
                  },
                  {
                    path: 'clubs',
                    children: [
                      { index: true, element: tracked(<AdminClubs />) },
                      { path: 'register', element: tracked(<AdminClubRegister />) },
                      { path: 'edit', element: tracked(<AdminClubEdit />) },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      // 정의되지 않은 경로는 인증과 무관하게 NotFound를 보여준다. (public)
      {
        path: '*',
        element: tracked(<NotFound />),
      },
    ],
  },
]);
